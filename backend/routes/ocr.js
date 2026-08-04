const express = require('express');
const router = express.Router();
const multer = require('multer');
const { Groq } = require('groq-sdk');
const Prescription = require('../models/Prescription');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

if (!process.env.GROQ_API_KEY) {
  console.error('🚨 GROQ_API_KEY is not set in environment variables');
}
// Initialize Groq client
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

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

const SYSTEM_INSTRUCTION = `You are an advanced clinical pharmacist assistant. Carefully inspect the handwritten doctor prescription note in this image. Decode the handwriting accurately to identify the doctor/clinic name, the diagnosis, and each listed medication. Then, create a field called summarySentence written in plain, clear, friendly English prose that explicitly details what the patient needs to consume, their respective dosages, and exact timing parameters. Return your final answer strictly as a raw, single JSON object matching this schema structure:
{
"doctorDetails": "string",
"diagnosis": "string",
"summarySentence": "string",
"medications": [{ "name": "string", "frequency": "string", "duration": "string", "instruction": "string" }]
}`;

router.post('/', protect, upload.single('image'), async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(500).json({ success: false, message: "AI Scanning service key is not configured" });
    }

    if (!req.file) {
      throw new Error("No image file provided.");
    }

    // Convert the incoming req.file from disk into a base64 Data URL for Groq Vision
    const fileBuffer = fs.readFileSync(req.file.path);
    const base64Image = fileBuffer.toString("base64");
    const imageUrl = `data:${req.file.mimetype};base64,${base64Image}`;

    // Automatic Fallback Sequence for Groq Vision Models
    let text;
    const fallbackModels = [
      "meta-llama/llama-4-scout-17b-16e-instruct"
    ];
    
    for (let i = 0; i < fallbackModels.length; i++) {
      try {
        const modelName = fallbackModels[i];
        console.log(`[OCR] Attempting generation with model: ${modelName}`);
        
        const chatCompletion = await groq.chat.completions.create({
          model: modelName,
          messages: [
            {
              role: "system",
              content: SYSTEM_INSTRUCTION
            },
            {
              role: "user",
              content: [
                {
                  type: "image_url",
                  image_url: {
                    url: imageUrl
                  }
                }
              ]
            }
          ],
          response_format: { type: "json_object" }
        });
        
        text = chatCompletion.choices[0].message.content;
        console.log(`[OCR] Success with model: ${modelName}`);
        break; // Break out of loop if successful
      } catch (err) {
        console.error(`[OCR] Model ${fallbackModels[i]} failed:`, err.message);
        if (i === fallbackModels.length - 1) {
          throw new Error(`All Groq Vision models failed. Last error: ${err.message}`);
        }
      }
    }

    // Attempt to clean any potential markdown wrap text from the response
    let jsonString = text.trim();
    if (jsonString.startsWith('```json')) {
      jsonString = jsonString.slice(7, -3).trim();
    } else if (jsonString.startsWith('```')) {
      jsonString = jsonString.slice(3, -3).trim();
    }

    const parsedData = JSON.parse(jsonString);

    // Save to the database to keep track of history
    const newPrescription = new Prescription({
      userId: req.user.id,
      doctorDetails: parsedData.doctorDetails || "Not detected",
      diagnosis: parsedData.diagnosis || "Not detected",
      summarySentence: parsedData.summarySentence || "",
      medications: parsedData.medications || [],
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

      // --- STEP 2: POST-SCAN CROSS-CHECK LOGIC ---
      if (activeAllergies.length > 0 && parsedData.medications) {
        parsedData.medications.forEach(med => {
          const drugName = (med.name || "").toLowerCase();
          const conflict = activeAllergies.find(allergy => drugName.includes(allergy.toLowerCase()));
          
          if (conflict) {
            const warningText = `OCR Scan found conflict with your known ${conflict} allergy. Medication: ${med.name}.`;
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

    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

    res.json({ success: true, data: savedPrescription });

  } catch (error) {
    console.error("Scan Error:", error);
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
