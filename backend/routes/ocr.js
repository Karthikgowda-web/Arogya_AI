const express = require('express');
const router = express.Router();
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Prescription = require('../models/Prescription');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

if (!process.env.GEMINI_API_KEY) {
  console.error('🚨 GEMINI_API_KEY is not set in environment variables');
}
// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const fs = require('fs');
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage: storage });

function fileToGenerativePart(filePath, mimeType) {
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
      mimeType
    },
  };
}

router.post('/', protect, upload.single('image'), async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(500).json({ success: false, error: "AI Scanning service key is not configured on the server." });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: "No prescription image file received." });
    }

    const imagePart = fileToGenerativePart(req.file.path, req.file.mimetype);

    const prompt = `You are an expert clinical pharmacist AI. Analyze this medical prescription photo carefully.
Extract all details and return ONLY a valid JSON object with this exact structure:
{
  "doctorDetails": "Doctor name, clinic, or hospital (or 'Not detected')",
  "diagnosis": "Stated medical condition or symptoms (or 'General Consultation')",
  "summarySentence": "Brief 1-sentence summary of prescription instructions",
  "medications": [
    {
      "name": "Medication Brand/Generic Name",
      "dosage": "Dosage (e.g. 500mg, 1 tablet, 10ml)",
      "frequency": "Frequency (e.g. Twice daily, Once daily, 1-0-1)",
      "duration": "Duration (e.g. 5 days, 1 week)",
      "instructions": "Directions (e.g. Take after meals, with warm water)"
    }
  ]
}
If no medications are visible or the image is unreadable, return:
{ "doctorDetails": "Not detected", "diagnosis": "Not detected", "summarySentence": "No medications detected", "medications": [] }
Return ONLY raw JSON without markdown code fences or conversational text.`;

    const candidateModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
    let responseText = null;
    let lastModelError = null;

    for (const modelName of candidateModels) {
      try {
        console.log(`[OCR] Attempting vision analysis with model: ${modelName}`);
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent([prompt, imagePart]);
        responseText = result.response.text().trim();
        console.log(`[OCR] Successfully generated content with model: ${modelName}`);
        break;
      } catch (modelErr) {
        console.warn(`[OCR] Model ${modelName} invocation failed:`, modelErr.message);
        lastModelError = modelErr;
      }
    }

    if (!responseText) {
      throw new Error(`Vision AI extraction failed: ${lastModelError?.message || 'Model service unavailable'}`);
    }

    // Resilient JSON extraction
    let parsedData = {
      doctorDetails: "Not detected",
      diagnosis: "General Consultation",
      summarySentence: "",
      medications: []
    };

    try {
      const cleanedJson = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const objMatch = cleanedJson.match(/\{[\s\S]*\}/);
      const arrMatch = cleanedJson.match(/\[[\s\S]*\]/);

      if (objMatch) {
        const parsed = JSON.parse(objMatch[0]);
        parsedData.doctorDetails = parsed.doctorDetails || "Not detected";
        parsedData.diagnosis = parsed.diagnosis || "General Consultation";
        parsedData.summarySentence = parsed.summarySentence || "";
        parsedData.medications = Array.isArray(parsed.medications) ? parsed.medications : [];
      } else if (arrMatch) {
        parsedData.medications = JSON.parse(arrMatch[0]);
      } else {
        const parsed = JSON.parse(cleanedJson);
        if (Array.isArray(parsed)) {
          parsedData.medications = parsed;
        } else if (typeof parsed === 'object') {
          parsedData = { ...parsedData, ...parsed };
        }
      }
    } catch (parseErr) {
      console.error("[OCR JSON Parse Error]:", parseErr.message, "Raw Response:", responseText);
      throw new Error("Unable to parse medications from AI response. Please upload a clearer, well-lit prescription image.");
    }

    // Format medications array
    const formattedMedications = (parsedData.medications || []).map(m => ({
      name: m.name || m.medicationName || "Prescribed Medication",
      dosage: m.dosage || "As directed",
      frequency: m.frequency || "Daily",
      duration: m.duration || "As prescribed",
      instruction: m.instructions || m.instruction || "Take as directed by doctor"
    }));

    parsedData.medications = formattedMedications;

    // Save to database
    const newPrescription = new Prescription({
      userId: req.user.id,
      doctorDetails: parsedData.doctorDetails || "Not detected",
      diagnosis: parsedData.diagnosis || "Not detected",
      summarySentence: parsedData.summarySentence || (formattedMedications.length > 0 ? `Prescribed ${formattedMedications.length} medication(s)` : "No medications detected"),
      medications: formattedMedications,
      rawOcrResult: parsedData
    });

    const savedPrescription = await newPrescription.save();

    const { dependentId } = req.body;
    const user = await User.findById(req.user.id);
    if (user) {
      let activeAllergies = [];
      let contextId = null;

      if (dependentId && dependentId !== 'undefined' && dependentId !== 'null') {
        const dependent = user.dependents.id(dependentId);
        if (dependent) {
          dependent.prescriptions.push(savedPrescription._id);
          activeAllergies = dependent.allergies || [];
          contextId = dependentId;
        }
      } else {
        user.prescriptions.push(savedPrescription._id);
        if (user.healthPassport && user.healthPassport.allergies && user.healthPassport.allergies !== 'None') {
          activeAllergies = user.healthPassport.allergies.split(',').map(a => a.trim());
        }
      }

      // Allergy Cross-Checking
      if (activeAllergies.length > 0 && formattedMedications.length > 0) {
        formattedMedications.forEach(med => {
          const drugName = (med.name || "").toLowerCase();
          const conflict = activeAllergies.find(allergy => drugName.includes(allergy.toLowerCase()));
          
          if (conflict) {
            const warningText = `Allergy conflict detected: ${med.name} matches your recorded allergy to ${conflict}.`;
            console.warn(`[ALLERGY ALERT] ${warningText}`);
            
            const newAlert = new Notification({
              userId: user._id,
              recipientId: user._id,
              profileContextId: contextId,
              type: 'allergy_alert',
              title: 'Critical Allergy Alert',
              message: warningText
            });
            
            newAlert.save().then(savedAlert => {
              const io = req.app.get('io');
              if (io) {
                 io.emit('new_notification', savedAlert);
              }
            }).catch(console.error);
          }
        });
      }

      await user.save();
    }

    res.json({ success: true, data: savedPrescription });

  } catch (error) {
    console.error("[OCR Route Error]:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to analyze prescription image." });
  } finally {
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkErr) {
        console.warn("[OCR] Could not remove temp file:", unlinkErr.message);
      }
    }
  }
});

module.exports = router;
