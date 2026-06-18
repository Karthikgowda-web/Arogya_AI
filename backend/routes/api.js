const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const { Groq } = require('groq-sdk');
const OpenAI = require('openai');
const Encounter = require('../models/Encounter');
const { protect } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync('uploads/')) fs.mkdirSync('uploads/');
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// OpenAI is optional — only initialise if a key is configured
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Session-based state (for development)
let conversationHistory = [];
let currentSessionText = "";

// @route   POST /api/reset
// @desc    Reset the conversation buffer
router.post('/reset', protect, (req, res) => {
  currentSessionText = "";
  res.json({ message: "Session reset successful" });
});

// @route   POST /api/analyze-text
// @desc    Analyze text symptoms directly
router.post('/analyze-text', protect, async (req, res) => {
  const { text } = req.body;
  const userLanguage = req.headers['x-user-language'] || 'en';
  if (!text) return res.status(400).json({ error: 'No text provided' });
  
  currentSessionText += " " + text;

  try {
    const analysisResponse = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are 'Dr. Aarogya', a Senior Medical Consultant AI. 
          Respond strictly in the language code: ${userLanguage}.
          
          TASK:
          1. Analyze symptoms from the PATIENT SESSION TRANSCRIPT.
          2. Provide Diagnosis, Symptoms Analysis, Medications (OTC), and Lifestyle advice.
          
          OUTPUT FORMAT (STRICT JSON ONLY):
          {
            "diagnosis": "...",
            "symptoms": "...",
            "medications": "...",
            "lifestyle": "...",
            "keywords": []
          }`
        },
        {
          role: "user",
          content: `PATIENT SESSION TRANSCRIPT:\n"${currentSessionText}"`
        }
      ],
      response_format: { type: "json_object" }
    });

    const analysis = JSON.parse(analysisResponse.choices[0].message.content);
    
    res.json({
      transcript: text,
      fullSessionText: currentSessionText,
      analysis: analysis,
      encounterId: null // Optional: add persistence if needed
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// @route   POST /api/transcribe
// @desc    Transcribe audio and analyze symptoms
router.post('/transcribe', protect, upload.single('audio'), async (req, res) => {
  console.log('Received transcription request...');
  const userLanguage = req.headers['x-user-language'] || 'en';
  try {
    if (!req.file) {
      console.log('No file in request');
      return res.status(400).json({ error: 'No audio file provided' });
    }

    // 1. Transcribe
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model: "whisper-large-v3",
      response_format: "json",
    });
    
    const newTranscript = transcription.text.trim();
    
    // Cumulative Session Buffer
    if (newTranscript.length > 2) {
      currentSessionText += " " + newTranscript;
    }
    
    console.log('Full Session Text:', currentSessionText);

    // 2. Analyze with LLM using Groq
    console.log('Starting analysis with Groq (Llama 3)...');
    
    const analysisResponse = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are 'Dr. Aarogya', a Senior Medical Consultant AI. 
          Respond strictly in the language code: ${userLanguage}.
          
          TASK:
          1. Analyze symptoms from the PATIENT SESSION TRANSCRIPT.
          2. Provide Diagnosis, Symptoms Analysis, Medications (OTC), and Lifestyle advice.
          
          OUTPUT FORMAT (STRICT JSON ONLY):
          {
            "diagnosis": "...",
            "symptoms": "...",
            "medications": "...",
            "lifestyle": "...",
            "keywords": []
          }`
        },
        {
          role: "user",
          content: `PATIENT SESSION TRANSCRIPT:\n"${currentSessionText}"`
        }
      ],
      response_format: { type: "json_object" }
    });

    const analysis = JSON.parse(analysisResponse.choices[0].message.content);

    console.log('Analysis result:', analysis);

    // --- Persistence Logic ---
    let encounterId = null;
    const isFiller = /^(thank you|thanks|namaste|hello|hi|ok|bye|ಧನ್ಯವಾದಗಳು|ನಮಸ್ಕಾರ)$/i.test(newTranscript);
    
    if (!isFiller && analysis.diagnosis && !analysis.diagnosis.toLowerCase().includes("none")) {
      try {
        const newEncounter = new Encounter({
          userId: req.user.id,
          originalTranscript: currentSessionText,
          detectedSymptoms: analysis.symptoms,
          aiSuggestion: `${analysis.diagnosis}\n\nMedications: ${analysis.medications}\n\nLifestyle: ${analysis.lifestyle}`,
          keywords: analysis.keywords || []
        });
        const savedEncounter = await newEncounter.save();
        encounterId = savedEncounter._id;
        console.log('Encounter saved to DB:', encounterId);
      } catch (dbError) {
        console.error('Database save error:', dbError);
      }
    }

    // Cleanup
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

    res.json({
      transcript: newTranscript,
      fullSessionText: currentSessionText,
      analysis: analysis,
      encounterId
    });
  } catch (error) {
    console.error('DETAILED ERROR:', error);
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: 'Processing failed', details: error.message });
  }
});

const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');

// @route   POST /api/users/save
// @desc    Save patient profile username directly into MongoDB
router.post('/users/save', async (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }
  try {
    let patient = await Patient.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (!patient) {
      patient = new Patient({
        name,
        medicalHistory: [],
        prescriptions: []
      });
      await patient.save();
    }
    res.json(patient);
  } catch (error) {
    console.error('Save error:', error);
    res.status(500).json({ error: 'Database save failed' });
  }
});

// @route   POST /api/users/login
// @desc    Register or fetch a patient by name
router.post('/users/login', async (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }
  try {
    let patient = await Patient.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (!patient) {
      patient = new Patient({
        name,
        medicalHistory: [],
        prescriptions: []
      });
      await patient.save();
    }
    res.json(patient);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Database login failed' });
  }
});


// @route   GET /api/history
// @desc    Fetch recent medical history (Encounters & Prescriptions)
router.get('/history', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let prescriptionIds = [];
    if (req.query.dependentId) {
      const dependent = user.dependents.id(req.query.dependentId);
      prescriptionIds = dependent ? dependent.prescriptions : [];
    } else {
      prescriptionIds = user.prescriptions || [];
    }

    const encounters = await Encounter.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(5);
    const prescriptions = await Prescription.find({ _id: { $in: prescriptionIds } }).sort({ createdAt: -1 }).limit(5);

    res.json({
      encounters,
      prescriptions
    });
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
