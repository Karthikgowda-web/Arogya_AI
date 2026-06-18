const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { Groq } = require('groq-sdk');
const knowledgeStore = require('../services/knowledgeStore');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post('/voice-analyze', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No audio file provided." });
    }

    // 1. Save buffer to temporary file for Groq Audio API
    const tempDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    const tempFilePath = path.join(tempDir, `temp_${Date.now()}.mp3`);
    fs.writeFileSync(tempFilePath, req.file.buffer);

    console.log("Transcribing audio...");
    
    // 2. Transcribe Audio using Whisper
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(tempFilePath),
      model: "whisper-large-v3-turbo",
      response_format: "json",
    });
    
    // Clean up temp file
    fs.unlinkSync(tempFilePath);
    
    const transcribedText = transcription.text;
    console.log("Transcription result:", transcribedText);

    if (!transcribedText || transcribedText.trim() === '') {
      return res.status(200).json({
        success: true,
        data: {
          primaryCondition: "No Voice Detected",
          urgencyLevel: "Low",
          careSteps: "We couldn't hear any symptoms. Please try recording again in a quiet environment."
        }
      });
    }

    // 3. Analyze text with LLM
    const SYSTEM_INSTRUCTION = `You are an expert AI clinical triage assistant. Analyze the user's spoken symptoms: "${transcribedText}".
Determine the primary condition/symptom, assign an urgency level (High, Medium, or Low), and provide immediate care steps or advice.
Return ONLY a valid JSON object with the following exact keys: "primaryCondition", "urgencyLevel", "careSteps". Do not include any markdown formatting.`;

    const chatCompletion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "system", content: SYSTEM_INSTRUCTION }],
      response_format: { type: "json_object" }
    });

    let jsonString = chatCompletion.choices[0].message.content.trim();
    const resultData = JSON.parse(jsonString);

    res.status(200).json({
      success: true,
      data: resultData
    });

  } catch (err) {
    console.error("Voice Analyze Error:", err);
    res.status(500).json({ success: false, error: "Failed to process voice data" });
  }
});

// New Text-Based RAG Endpoint
router.post('/analyze-text', async (req, res) => {
  try {
    const { symptomText, category = "prescription_qa" } = req.body;
    
    if (!symptomText || symptomText.trim() === '') {
      return res.status(400).json({ success: false, error: "Symptom text is required." });
    }

    console.log("[Symptoms] Analyzing text with RAG:", symptomText);

    // 1. Search knowledge index
    const topChunks = knowledgeStore.search(symptomText, category, 3);
    const contextText = topChunks.map(c => c.text).join("\n\n");

    // 2. Analyze text with LLM
    const SYSTEM_INSTRUCTION = `You are an expert AI clinical triage assistant. Analyze the user's detailed physical symptoms.
    
### CLINICAL KNOWLEDGE REFERENCE ###
${contextText || "No strict medical reference matched. Use general clinical knowledge."}

Determine the primary condition/symptom, assign an urgency level (High, Medium, or Low), and provide immediate care steps or advice.
Return ONLY a valid JSON object with the following exact keys: 
- "primaryCondition" (string)
- "urgencyLevel" (string)
- "careSteps" (an array of strings representing bullet points)

Do not include any markdown formatting. Output pure JSON.`;

    const chatCompletion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_INSTRUCTION },
        { role: "user", content: symptomText }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2
    });

    let jsonString = chatCompletion.choices[0].message.content.trim();
    if (jsonString.startsWith('```json')) jsonString = jsonString.slice(7, -3).trim();
    else if (jsonString.startsWith('```')) jsonString = jsonString.slice(3, -3).trim();

    const resultData = JSON.parse(jsonString);

    // If backend provided careSteps as string, wrap it. Else keep array.
    if (!Array.isArray(resultData.careSteps)) {
      resultData.careSteps = [resultData.careSteps];
    }

    res.status(200).json({
      success: true,
      data: resultData
    });

  } catch (err) {
    console.error("Text Analyze Error:", err);
    res.status(500).json({ success: false, error: "Failed to process text data" });
  }
});

module.exports = router;
