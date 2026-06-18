const { Groq } = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const translationMiddleware = async (req, res, next) => {
  console.log(`[Middleware] Incoming request: ${req.method} ${req.url}`);
  
  // Skip translation for transcription and translation routes as they handle it internally
  if (req.url.includes('/transcribe') || req.url.includes('/translate')) {
    return next();
  }

  // Capture the original res.json to translate the content
  const originalJson = res.json;

  res.json = async function (data) {
    const acceptLang = req.headers['accept-language'] || 'en';
    // Extract primary language code (e.g. "en-US,en;q=0.9" -> "en")
    const targetLang = acceptLang.split(',')[0].split('-')[0].trim().toLowerCase();
    
    // Only translate if not English and data contains translatable fields
    if (targetLang !== 'en' && data && (data.message || data.text || data.diagnosis || data.analysis)) {
      try {
        const textToTranslate = JSON.stringify(data);
        const response = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: `Translate the following JSON data into ${targetLang}. Keep the keys exactly as they are. Only translate the values.`
            },
            {
              role: "user",
              content: textToTranslate
            }
          ],
          response_format: { type: "json_object" }
        });
        
        const translatedData = JSON.parse(response.choices[0].message.content);
        return originalJson.call(this, translatedData);
      } catch (error) {
        console.error('Translation error:', error);
        return originalJson.call(this, data);
      }
    }
    
    return originalJson.call(this, data);
  };

  next();
};

module.exports = translationMiddleware;
