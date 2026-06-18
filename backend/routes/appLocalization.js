const express = require('express');
const router = express.Router();
const { Groq } = require('groq-sdk');

if (!process.env.GROQ_API_KEY) {
  console.error('🚨 GROQ_API_KEY is not set in environment variables');
}

// Initialize Groq client
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// @route   POST /api/app-localization/translate
// @desc    Translate UI dictionary localization using Groq
router.post('/translate', async (req, res) => {
  try {
    const { targetLanguage } = req.body;
    const appDictionary = req.body.appDictionary || req.body.baselineAppDictionary;

    if (!targetLanguage) {
      return res.status(400).json({ error: 'targetLanguage is required' });
    }
    if (!appDictionary || typeof appDictionary !== 'object') {
      return res.status(400).json({ error: 'appDictionary object is required' });
    }

    const systemPrompt = 'You are an elite UX/UI localization agent specialized in medical software applications. You will receive a structured JSON key-value map containing the English text descriptions for the entire application interface (buttons, card labels, action alerts, menu items). Translate every single value value string into fluent, accessible [targetLanguage] text structures. Do not modify or alter the tracking object keys. Return exclusively the final raw, parsable JSON structure without adding markdown code blocks or explanatory text blocks.'
      .replace('[targetLanguage]', targetLanguage);

    const userPrompt = `Translate the following dictionary values into ${targetLanguage}:\n${JSON.stringify(appDictionary)}`;

    const fallbackModels = [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "llama3-8b-8192"
    ];

    let resultDict = null;

    for (let i = 0; i < fallbackModels.length; i++) {
      const model = fallbackModels[i];
      try {
        console.log(`[AppLocalization] Attempting translation using model: ${model}`);
        
        const chatCompletion = await groq.chat.completions.create({
          model: model,
          messages: [
            {
              role: "system",
              content: systemPrompt
            },
            {
              role: "user",
              content: userPrompt
            }
          ],
          response_format: { type: "json_object" }
        });

        const responseText = chatCompletion.choices[0].message.content.trim();
        resultDict = JSON.parse(responseText);
        console.log(`[AppLocalization] Successfully translated using model: ${model}`);
        break;
      } catch (err) {
        console.error(`[AppLocalization] Model ${model} failed:`, err.message);
        if (i === fallbackModels.length - 1) {
          throw err;
        }
      }
    }

    if (!resultDict) {
      throw new Error('Failed to retrieve translations from Groq');
    }

    const responsePayload = {
      ...resultDict,
      translatedDictionary: resultDict
    };

    return res.json(responsePayload);

  } catch (error) {
    console.error('Localization translation error:', error);
    return res.status(500).json({ error: 'Localization translation failed', details: error.message });
  }
});

module.exports = router;
