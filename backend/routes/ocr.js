const express = require('express');
const router = express.Router();
const multer = require('multer');
const { Groq } = require('groq-sdk');
const Prescription = require('../models/Prescription');
const User = require('../models/User');
const Notification = require('../models/Notification');

if (!process.env.GROQ_API_KEY) {
  console.error('🚨 GROQ_API_KEY is not set in environment variables');
}
// Initialize Groq client
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Use multer to accept a single file upload on a form-data field named 'image'
const upload = multer({ storage: multer.memoryStorage() });

const SYSTEM_INSTRUCTION = `You are an advanced clinical pharmacist assistant. Carefully inspect the handwritten doctor prescription note in this image. Decode the handwriting accurately to identify the doctor/clinic name, the diagnosis, and each listed medication. Then, create a field called summarySentence written in plain, clear, friendly English prose that explicitly details what the patient needs to consume, their respective dosages, and exact timing parameters. Return your final answer strictly as a raw, single JSON object matching this schema structure:
{
"doctorDetails": "string",
"diagnosis": "string",
"summarySentence": "string",
"medications": [{ "name": "string", "frequency": "string", "duration": "string", "instruction": "string" }]
}`;

router.post('/', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      throw new Error("No image file provided.");
    }

    // Convert the incoming req.file.buffer into a base64 Data URL for Groq Vision
    const base64Image = req.file.buffer.toString("base64");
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
      doctorDetails: parsedData.doctorDetails || "Not detected",
      diagnosis: parsedData.diagnosis || "Not detected",
      summarySentence: parsedData.summarySentence || "",
      medications: parsedData.medications || [],
      rawOcrResult: parsedData
    });

    const savedPrescription = await newPrescription.save();

    const { userId, dependentId } = req.body;
    if (userId && userId !== 'undefined' && userId !== 'null') {
      const user = await User.findById(userId);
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
    }

    res.json({ success: true, data: savedPrescription });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
