const express = require('express');
const router = express.Router();
const { Groq } = require('groq-sdk');

// Guard for API key – same pattern as other routes
if (!process.env.GROQ_API_KEY) {
  console.error('🚨 GROQ_API_KEY is not set – translation-all endpoint disabled');
  router.use((req, res) => {
    res.status(500).json({ error: 'GROQ_API_KEY not configured on server' });
  });
}

// Initialize Groq client
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Map UI language names to ISO‑639‑1 codes (same as translate endpoint)
const languageMap = {
  English: 'en',
  Hindi: 'hi',
  Kannada: 'kn',
  Tamil: 'ta',
  Telugu: 'te',
  Arabic: 'ar',
};

/**
 * POST /api/translate-all
 * Body: {
 *   doctorDetails: string,
 *   diagnosis: string,
 *   summarySentence: string,
 *   medications: [{ name, frequency, duration, instruction }],
 *   targetLanguage: string
 * }
 *
 * Returns the same structure with all textual fields translated into the target language.
 */
router.post('/', async (req, res) => {
  try {
    const {
      doctorDetails,
      diagnosis,
      summarySentence,
      medications,
      targetLanguage,
    } = req.body;

    // Basic validation
    if (!doctorDetails || !diagnosis || !summarySentence || !Array.isArray(medications) || !targetLanguage) {
      return res.status(400).json({ error: 'Missing required fields in request body.' });
    }

    const langCode = languageMap[targetLanguage] || 'en';

    // Build prompt – embed the data as JSON (pretty‑printed for readability)
    const dataPayload = JSON.stringify({ doctorDetails, diagnosis, summarySentence, medications }, null, 2);
    const prompt = `You are an advanced medical localization expert. Translate the entire provided medical data package into fluent, clear, conversational ${langCode} (the language code for ${targetLanguage}).

Translate the doctor details, diagnosis terms, and the main summary sentence beautifully.

For the medications array, translate the timing frequencies (e.g., morning, night) and explicit instructions (e.g., after food, before sleep) completely so a native‑speaking patient can follow them with absolute safety. Keep brand tablet names legible or phonetically translated if appropriate.

Return ONLY a raw JSON object that matches the original structure exactly, with all string fields translated:
${dataPayload}

The output must be valid JSON with the same keys.
`;

    console.log('🔄 translate‑all request →', { targetLanguage, langCode });

    const fallbackModels = [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "llama3-8b-8192"
    ];
    let rawResponse = '';

    for (let i = 0; i < fallbackModels.length; i++) {
      try {
        console.log(`[Translate-All] Attempting with model: ${fallbackModels[i]}`);
        const chatCompletion = await groq.chat.completions.create({
          model: fallbackModels[i],
          messages: [
            {
              role: "system",
              content: "You are an advanced medical localization expert. You must output your response in JSON format matching the original structure exactly."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          response_format: { type: "json_object" }
        });
        rawResponse = chatCompletion.choices[0].message.content.trim();
        console.log(`[Translate-All] Success with model: ${fallbackModels[i]}`);
        break;
      } catch (err) {
        console.error(`[Translate-All] Model ${fallbackModels[i]} failed:`, err.message);
        if (i === fallbackModels.length - 1) throw err;
      }
    }

    // Clean JSON response (remove markdown blocks if present)
    let cleanedResponse = rawResponse;
    if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    }

    console.log('[Translate-All] Raw Response from Groq:', rawResponse);
    console.log('[Translate-All] Cleaned Response:', cleanedResponse);

    // The model should return a JSON string – attempt to parse it
    let translatedObj;
    try {
      translatedObj = JSON.parse(cleanedResponse);
      console.log('[Translate-All] Successfully parsed JSON:', translatedObj);
    } catch (parseErr) {
      console.error('Failed to parse Groq JSON response:', parseErr);
      // If parsing fails, fall back to returning the raw string for debugging
      return res.status(500).json({ error: 'Groq returned malformed JSON.', rawResponse });
    }

    res.json(translatedObj);
  } catch (error) {
    console.error('translate‑all error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
