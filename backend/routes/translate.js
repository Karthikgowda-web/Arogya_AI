const express = require('express');
const router = express.Router();
const { Groq } = require('groq-sdk');

if (!process.env.GROQ_API_KEY) {
  console.error('🚨 GROQ_API_KEY is not set in environment variables');
}
// Initialize Groq client
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const languageMap = {
  English: 'en',
  Hindi: 'hi',
  Kannada: 'kn',
  Tamil: 'ta',
  Telugu: 'te',
  Arabic: 'ar'
};

router.post('/', async (req, res) => {
  try {
    const { textToTranslate, targetLanguage } = req.body;
    const langCode = languageMap[targetLanguage] || 'en';

    if (!textToTranslate || !targetLanguage) {
      return res.status(400).json({ error: 'Please provide both textToTranslate and targetLanguage.' });
    }

    const prompt = `You are a professional medical translator. Translate the following prescription summary sentence accurately into fluent, easy-to-understand, conversational ${targetLanguage} (ISO code: ${langCode}). Do not change the drug names or dosages, but translate all timing directions (e.g., morning, after food) perfectly so an elderly native speaker can understand it flawlessly. Return ONLY the translated string response.

Text to translate:
"${textToTranslate}"`;

    console.log('Translation request:', { textToTranslate, targetLanguage, langCode });
    const fallbackModels = [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "llama3-8b-8192"
    ];
    let translatedText;

    for (let i = 0; i < fallbackModels.length; i++) {
      try {
        console.log(`[Translate] Attempting generation with model: ${fallbackModels[i]}`);
        const chatCompletion = await groq.chat.completions.create({
          model: fallbackModels[i],
          messages: [
            {
              role: "system",
              content: "You are a professional medical translator."
            },
            {
              role: "user",
              content: prompt
            }
          ]
        });
        translatedText = chatCompletion.choices[0].message.content.trim();
        console.log(`[Translate] Success with model: ${fallbackModels[i]}`);
        break;
      } catch (err) {
        console.error(`[Translate] Model ${fallbackModels[i]} failed:`, err.message);
        if (i === fallbackModels.length - 1) throw err;
      }
    }

    res.json({ translatedText });

  } catch (error) {
    console.error('Translation error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
