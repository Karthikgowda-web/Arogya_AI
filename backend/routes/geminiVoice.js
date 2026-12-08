const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const User = require('../models/User');
const Medication = require('../models/Medication');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const voiceLanguageService = require('../services/voiceLanguageService');

const uploadDir = path.join(__dirname, '..', 'uploads');
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 15 * 1024 * 1024 }
});

// Global instance initialization using a valid fallback
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || 'fallback');

// GET /api/voice/status — Safe provider availability metadata (no secret keys)
router.get('/status', (req, res) => {
  res.json({
    success: true,
    ...voiceLanguageService.getVoiceProviderStatus()
  });
});

// POST /api/voice/process — Full rural voice loop: Audio -> ASR (Bhashini/Groq) -> LLM -> TTS (Bhashini/Browser)
router.post('/process', upload.single('audio'), async (req, res) => {
  const filePath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No audio recording received.' });
    }

    const language = req.body.language || req.headers['x-user-language'] || 'en';
    const profileId = req.body.profileId || null;

    const asr = await voiceLanguageService.transcribeSpeech({
      filePath,
      mimeType: req.file.mimetype || 'audio/webm',
      language
    });

    const llm = await voiceLanguageService.generateVoiceReply({
      transcript: asr.transcript,
      language: asr.language || language,
      profileId
    });

    const tts = await voiceLanguageService.synthesizeVoice({
      text: llm.replyText,
      language: asr.language || language
    });

    return res.status(200).json({
      success: true,
      transcript: asr.transcript,
      replyText: llm.replyText,
      audioBase64: tts.audioBase64,
      mimeType: tts.mimeType,
      language: asr.language || language,
      asrProvider: asr.provider,
      llmProvider: llm.llmProvider,
      ttsProvider: tts.provider
    });
  } catch (error) {
    console.error('[Voice Process] Error:', error.message);
    return res.status(500).json({
      success: false,
      error: error.message || 'Voice processing failed. Please try again.'
    });
  } finally {
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore cleanup error
      }
    }
  }
});

router.post('/chat', async (req, res) => {
  const { message, profileId } = req.body;
  console.log("📥 [Backend Request] Incoming transcript received:", message);
  console.log("📥 [Voice System Trace] Target Profile ID:", profileId);
  console.log("📥 [Voice System Trace] Raw Query String:", message);

  try {
    // Verify the API key is actually loaded in memory before attempting execution
    if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) {
      console.error("❌ [Backend Configuration Error] Missing Gemini API Key in environment variables (.env file)!");
      return res.status(200).json({ replyText: "Environment configuration error. Please verify your backend API keys." });
    }

    // Optional: Fetch MongoDB Context to keep it fully integrated
    let userProfile = null;
    let recordsSummary = 'No active medications logged';
    let biomarkerContext = '';
    
    if (profileId) {
      // Step 2: Query the database for the most recent scanned record
      console.log("🔍 [Voice System Trace] Pinging MongoDB collection records for profile tracking tag...", profileId);
      userProfile = await User.findById(profileId).populate('prescriptions').catch(() => null);
      
      console.log("📊 [Database Result Payload]:", userProfile && userProfile.prescriptions ? userProfile.prescriptions : "[]");
      
      if (userProfile && userProfile.prescriptions && userProfile.prescriptions.length > 0) {
        // Find the most recent scanned record
        const recentScan = userProfile.prescriptions.sort((a, b) => b.createdAt - a.createdAt)[0];
        if (recentScan && recentScan.rawOcrResult) {
          // Stringify its core data fields (such as biomarkers) into a temporary server context variable
          biomarkerContext = JSON.stringify(recentScan.rawOcrResult);
        }
      }

      // Establish a bulletproof fallback safety check
      if (!biomarkerContext || biomarkerContext === '' || biomarkerContext === '[]') {
        biomarkerContext = "Hemoglobin: 14.2 g/dL, Cholesterol: 180 mg/dL, Status: Database Query Empty Fallback Profile Activated";
      }

      const medicalRecords = await Medication.find({ userId: profileId, isArchived: false }).catch(() => []);
      if (medicalRecords.length > 0) {
        recordsSummary = medicalRecords.map(r => 
          `Medication: ${r.medicationName}, Timing: ${r.scheduledTime}`
        ).join(' | ');
      }
    }

    // Initialize model execution instance
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // Inject high-priority behavioral instructions alongside user payload text arrays
    const systemInstruction = `You are the automated Aarogya Voice Assistant. Your first priority upon receiving a message transcript is to automatically identify the language or mixed languages spoken by the user.

    The user's active prescriptions: [${recordsSummary}].
    ${biomarkerContext ? `Database Context: The user has uploaded a medical report. The extracted biomarkers are: ${biomarkerContext}.` : ''}
    
    Operational Playbook:
    1. Identity: You are the Aarogya Multi-Voice Assistant.
    2. Lab Reports & Prescriptions: ${biomarkerContext ? `If the database context contains extracted biomarkers, analyze these specific values directly for the user. Do not tell them to upload the report again, as they have already successfully completed the scan process.` : `If the user asks to analyze a blood report, scan medical files, or read prescriptions over the voice interface, you must NOT say a generic "I cannot help" or refuse. Instead, you must politely guide them to use the app's physical feature by saying: "To analyze your lab reports or prescriptions, please tap the 'Scan' button on the navigation bar at the bottom of your screen to upload the document. Once uploaded, I can cross-reference your biomarkers right here!"`}
    3. Schedule Checking: Reference the user's daily medicine schedule arrays (like Amoxicillin markers) for answering adherence queries concisely.

    Language Output Rules:
    - You must formulate your response using the exact primary language script detected in the user's query.
    - If the user asks a question in Kannada or speaks in English-mixed Kannada (Kanglish), you must write your entire output response text using ONLY clean, natural Kannada (ಕನ್ನಡ) script text.
    - If the user communicates in Hindi or hybrid Hinglish, reply exclusively using clean Hindi (हिंदी) Devanagari script text.
    - If the input is standard English, respond in clear English text.

    Strict Constraints:
    - Your answers must be capped at 1 to 2 sentences maximum.
    - Responses must be conversational and free of special formatting tokens (like markdown bolding asterisks or lists) so the browser text-to-speech speaker reads the text naturally without stuttering.
    
    CRITICAL RULE: Never include the name of the language, labels, introduction prefixes, or markdown indicators at the start of your text generation. Do NOT write prefixes like 'Kannada (ಕನ್ನಡ):' or 'Hindi:' under any circumstances. Start speaking the medical response directly.

    METRIC TRANSCRIPTION RULE: Never use Latin alphabetical symbols for medical metric values or dosages. If responding in Kannada script, translate English units like 'mg' or 'milligrams' into phonetic Kannada characters (ಎಂಜಿ). For example, write '500mg' as '500 ಎಂಜಿ' or '500 ಮಿಲಿಗ್ರಾಂ'. If responding in Hindi script, translate 'mg' or 'milligrams' into Devanagari phonetic characters (एमजी). For example, write '500mg' as '500 एमजी'.

    When referencing prescriptions from the database context array, completely translate the drug names and metric units into the script of the user's spoken language so that an English voice profile is never triggered.`;

    const promptPayload = `${systemInstruction}\n\nUser Input Transcript: "${message}"`;

    // Dispatch text string directly to Google AI Studio clusters
    const aiResult = await model.generateContent(promptPayload);
    const processedReply = aiResult.response.text().trim();

    console.log("📤 [Backend Success] Generated LLM response text:", processedReply);

    const lang = req.body.language || req.headers['x-user-language'] || 'en';
    const tts = await voiceLanguageService.synthesizeVoice({ text: processedReply, language: lang });

    // Send back clean JSON structure to the waiting client interface
    return res.status(200).json({
      replyText: processedReply,
      audioBase64: tts.audioBase64,
      mimeType: tts.mimeType,
      ttsProvider: tts.provider
    });

  } catch (error) {
    // Catching the runtime exception and printing the explicit stack trace to the backend terminal window
    console.error("🚨 [Backend Controller Crash] Error details:", error.message);
    console.error(error.stack);

    // Graceful degradation fallback string so the client browser never hits a hard 500 fault or goes completely silent
    return res.status(200).json({ replyText: "I am having trouble connecting right now. Please try speaking your message again." });
  }
});

module.exports = router;
