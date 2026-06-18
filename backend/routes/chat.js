const express = require('express');
const router = express.Router();
const { Groq } = require('groq-sdk');
const knowledgeStore = require('../services/knowledgeStore');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Endpoint: POST /api/chat/ask-arogya
router.post('/ask-arogya', async (req, res) => {
  try {
    const { message, activePrescriptions = "None currently active" } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    // 1. Search knowledge index (category: prescription_qa, pull top 3)
    const topChunks = knowledgeStore.search(message, 'prescription_qa', 3);
    const contextText = topChunks.map(c => `[Source: ${c.source}]\n${c.text}`).join("\n\n---\n\n");

    // 2. Build Groq System Instructions
    const systemInstruction = `You are a medical tracker assistant. Answer the user's question using ONLY this verified clinical reference context:
    
[Insert Retrieved Chunks Here]
${contextText || "No directly matching guidelines found in local index."}

Active Prescription Details:
[Insert Current Prescriptions Here]
${activePrescriptions}

Be concise, clear, and reassuring. Do NOT provide dangerous medical advice outside the bounds of the provided clinical context.`;

    const messages = [
      { role: "system", content: systemInstruction },
      { role: "user", content: message }
    ];

    // 3. Dispatch to Groq API
    const chatCompletion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: messages,
      temperature: 0.2, 
      stream: false // Note: Could be set to true and piped, but for simple axios integration returning standard JSON is safer.
    });

    const aiResponse = chatCompletion.choices[0].message.content;

    res.json({
      success: true,
      answer: aiResponse,
      sources: [...new Set(topChunks.map(c => c.source))] 
    });

  } catch (error) {
    console.error("[Chat API] Error:", error);
    res.status(500).json({ error: "Failed to process Ask Arogya query." });
  }
});

module.exports = router;
