const express = require('express');
const router = express.Router();
const { Groq } = require('groq-sdk');
const knowledgeStore = require('../services/knowledgeStore');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// POST /api/interactions/check
router.post('/check', async (req, res) => {
  try {
    const { medications } = req.body;
    
    if (!medications || !Array.isArray(medications) || medications.length === 0) {
      return res.status(400).json({ success: false, error: "An array of active medications is required." });
    }

    const medsString = medications.map(m => typeof m === 'string' ? m : m.name).join(", ");
    console.log("[Interactions] Screening active medications:", medsString);

    // Context retrieval (optional but helpful for localized manual guidelines if present)
    const topChunks = knowledgeStore.search(medsString, 'prescription_qa', 2);
    const contextText = topChunks.map(c => c.text).join("\n\n");

    const SYSTEM_INSTRUCTION = `You are an expert clinical pharmacologist AI.
Your task is to analyze the following list of active patient medications for any potentially dangerous drug-to-drug interactions, severe side effect overlaps, or critical food/lifestyle contraindications.

### MEDICATIONS TO CHECK ###
${medsString}

### CLINICAL CONTEXT (If relevant) ###
${contextText || "Use general advanced pharmacological knowledge."}

Return your analysis strictly as a JSON object matching this exact schema:
{
  "status": "Safe" | "Mild" | "Severe",
  "summary": "A brief overall safety message.",
  "findings": [
    {
      "severity": "Safe" | "Mild" | "Severe",
      "description": "Specific interaction detail or caution."
    }
  ]
}

If no major interactions exist, set "status" to "Safe" and provide a reassuring summary. Do not output markdown code blocks.`;

    const chatCompletion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_INSTRUCTION },
        { role: "user", content: `Please analyze these medications: ${medsString}` }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1
    });

    let jsonString = chatCompletion.choices[0].message.content.trim();
    if (jsonString.startsWith('```json')) jsonString = jsonString.slice(7, -3).trim();
    else if (jsonString.startsWith('```')) jsonString = jsonString.slice(3, -3).trim();

    const resultData = JSON.parse(jsonString);

    res.status(200).json({
      success: true,
      data: resultData
    });

  } catch (err) {
    console.error("Interaction Check Error:", err);
    res.status(500).json({ success: false, error: "Failed to perform drug interaction screening." });
  }
});

module.exports = router;
