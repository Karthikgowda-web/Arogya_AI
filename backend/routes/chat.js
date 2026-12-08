const express = require('express');
const router = express.Router();
const { Groq } = require('groq-sdk');
const { GoogleGenAI } = require('@google/genai');
const knowledgeStore = require('../services/knowledgeStore');

const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;

const gemini = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const GROQ_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

// Endpoint: POST /api/chat/ask-arogya
router.post('/ask-arogya', async (req, res) => {
  try {
    const {
      message,
      activePrescriptions = 'None currently active',
      history = []
    } = req.body;

    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const trimmedMsg = String(message).trim();

    // 1. Search knowledge index (search across all clinical manuals if category-specific yields none)
    let topChunks = knowledgeStore.search(trimmedMsg, 'prescription_qa', 3);
    if (topChunks.length === 0) {
      topChunks = knowledgeStore.search(trimmedMsg, null, 3);
    }
    const contextText = topChunks
      .map(c => `[Source: ${c.source}]\n${c.text}`)
      .join('\n\n---\n\n');

    // 2. Build System Instructions (supports both greetings and clinical queries)
    const systemInstruction = `You are Aarogya AI, a helpful, reassuring clinical knowledge assistant.
You have access to the user's clinical manuals, lab value ranges, and coding guidelines.

Clinical Reference Context:
${contextText || 'No specific manual excerpt matched this query.'}

Active Prescription Details:
${activePrescriptions}

Guidelines:
- Respond warmly and naturally to greetings (e.g. "hello", "hi") and general questions.
- For clinical, lab range, or medication questions, prioritize the Clinical Reference Context above when relevant.
- Be concise, clear, and reassuring. Do not prescribe medications or replace a qualified doctor.`;

    const sanitizedHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(m => m && typeof m.content === 'string' && ['user', 'assistant'].includes(m.role))
          .map(m => ({ role: m.role, content: m.content }))
      : [];

    const messages = [
      { role: 'system', content: systemInstruction },
      ...sanitizedHistory,
      { role: 'user', content: trimmedMsg }
    ];

    let aiResponse = null;
    let providerUsed = null;
    const providerErrors = [];

    // 3. Primary: Try Groq API
    if (groq) {
      for (const model of GROQ_MODELS) {
        try {
          const chatCompletion = await groq.chat.completions.create({
            model,
            messages,
            temperature: 0.2,
            stream: false
          });
          aiResponse = chatCompletion.choices?.[0]?.message?.content?.trim();
          if (aiResponse) {
            providerUsed = `groq:${model}`;
            break;
          }
        } catch (err) {
          providerErrors.push(`groq(${model}): ${err.status || ''} ${err.message}`);
        }
      }
    }

    // 4. Fallback: Try Google Gemini API if Groq failed or is unconfigured
    if (!aiResponse && gemini) {
      const conversationText = [
        systemInstruction,
        ...sanitizedHistory.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`),
        `User: ${trimmedMsg}`
      ].join('\n\n');

      for (const model of GEMINI_MODELS) {
        try {
          const geminiRes = await gemini.models.generateContent({
            model,
            contents: conversationText
          });
          aiResponse = geminiRes?.text?.trim();
          if (aiResponse) {
            providerUsed = `gemini:${model}`;
            break;
          }
        } catch (err) {
          providerErrors.push(`gemini(${model}): ${err.status || ''} ${err.message}`);
        }
      }
    }

    // 5. Graceful offline/local fallback if both external APIs fail
    if (!aiResponse) {
      console.error('[Chat API] All LLM providers failed:', providerErrors);
      const isGreeting = /^(hi|hello|hey|namaste|good\s*(morning|afternoon|evening))\b/i.test(trimmedMsg);
      if (isGreeting) {
        aiResponse = 'Hello! I am Aarogya AI. How can I help you with your medications, lab reports, or health questions today?';
        providerUsed = 'local-greeting';
      } else if (topChunks.length > 0) {
        aiResponse = `Here is the closest reference from your clinical manuals:\n\n${topChunks[0].text}`;
        providerUsed = 'local-rag';
      } else {
        return res.status(503).json({
          error: 'AI clinical assistant is temporarily unavailable. Please verify API keys or try again shortly.'
        });
      }
    }

    res.json({
      success: true,
      answer: aiResponse,
      provider: providerUsed,
      sources: [...new Set(topChunks.map(c => c.source))]
    });
  } catch (error) {
    console.error('[Chat API] Unhandled Error:', error);
    res.status(500).json({ error: 'Failed to process Ask Arogya query.' });
  }
});

module.exports = router;
