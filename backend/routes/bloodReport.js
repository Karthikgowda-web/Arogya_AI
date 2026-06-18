const express = require('express');
const router = express.Router();
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'fallback');
const upload = multer({ storage: multer.memoryStorage() });

// Endpoint: POST /api/blood-report/analyze
router.post('/analyze', upload.single('report'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No document or image asset found in request payload." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ message: "Server configuration error: Gemini API key is missing." });
    }

    // Ensure proper base64 data mapping for Gemini
    const base64Data = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype;

    console.log("Forwarding blood metrics payload safely to Gemini model ecosystem...");

    // Initialize stable generative AI model instance
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = "Analyze this blood report document. Extract major markers like Hemoglobin, WBC, WBC variants, and cholesterol values. Highlight metrics that sit out of traditional biological reference bounds and translate medical nomenclature into highly supportive, concise plain English text summaries. Return the data as a clean JSON object containing 'summary' (string) and 'analysis' (array of objects with 'biomarker', 'value', 'unit', 'status' (Normal/Warning/Critical), and 'explanation').";

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    };

    // Dispatch prompt and image to Gemini
    const aiResult = await model.generateContent([prompt, imagePart]);
    const responseText = aiResult.response.text();

    let evaluationResult;
    try {
      // Strip markdown backticks if Gemini includes them
      const cleanJsonStr = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      evaluationResult = JSON.parse(cleanJsonStr);
    } catch (parseError) {
      console.warn("Failed to parse Gemini JSON response directly:", parseError);
      evaluationResult = {
        summary: "Analyzed report details, but the AI did not return structured data.",
        analysis: []
      };
    }

    return res.status(200).json({ success: true, data: evaluationResult });

  } catch (error) {
    console.error("❌ Blood Report Processing Exception Footprint:", error.message);
    
    // Intercept API Quota limits so the frontend can notify the user intelligently
    if (error.message && error.message.toLowerCase().includes('quota')) {
      return res.status(429).json({ 
        message: "API Quota Exceeded. Our AI servers are currently overloaded. Please try again later."
      });
    }

    return res.status(500).json({ 
      message: "Internal analysis engine failure.", 
      errorDetails: error.message 
    });
  }
});

module.exports = router;
