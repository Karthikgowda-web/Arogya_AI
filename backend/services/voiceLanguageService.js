const fs = require('fs');
const { Groq } = require('groq-sdk');
const { GoogleGenAI } = require('@google/genai');
const User = require('../models/User');
const Reminder = require('../models/Reminder');
const Medication = require('../models/Medication');
const bhashiniService = require('./bhashiniService');

const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;

const gemini = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const GROQ_LLM_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
const GEMINI_LLM_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function getVoiceProviderMode() {
  const mode = String(process.env.VOICE_PROVIDER || 'auto').trim().toLowerCase();
  return ['auto', 'bhashini', 'fallback'].includes(mode) ? mode : 'auto';
}

function getVoiceProviderStatus() {
  return {
    mode: getVoiceProviderMode(),
    bhashiniConfigured: bhashiniService.isConfigured(),
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
  };
}

/**
 * Transcribe spoken audio:
 * 1. Bhashini ASR when configured & mode !== 'fallback'
 * 2. Fallback to Groq Whisper-large-v3
 */
async function transcribeSpeech({ filePath, audioBase64, mimeType = 'audio/webm', language = 'en' }) {
  const mode = getVoiceProviderMode();
  const base64Data = audioBase64 || (filePath ? fs.readFileSync(filePath).toString('base64') : null);

  if (mode !== 'fallback' && bhashiniService.isConfigured() && process.env.BHASHINI_ASR_SERVICE_ID) {
    try {
      const audioFormat = mimeType.includes('wav') ? 'wav' : mimeType.includes('mp3') ? 'mp3' : 'webm';
      return await bhashiniService.transcribeAudio({
        audioBase64: base64Data,
        sourceLanguage: language,
        audioFormat
      });
    } catch (err) {
      console.warn('[VoiceLanguageService] Bhashini ASR failed, falling back to Groq Whisper:', err.message);
      if (mode === 'bhashini') {
        throw err;
      }
    }
  }

  if (!groq || !filePath) {
    throw new Error('Speech transcription unavailable (Bhashini unconfigured and Groq Whisper unavailable).');
  }

  const transcription = await groq.audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: 'whisper-large-v3',
    language: bhashiniService.normalizeLang(language),
    response_format: 'json'
  });

  const transcript = (transcription.text || '').trim();
  if (!transcript) {
    throw new Error('No speech detected in audio.');
  }

  return {
    transcript,
    language: bhashiniService.normalizeLang(language),
    provider: 'groq-whisper'
  };
}

/**
 * Generate a simple, rural-friendly medical explanation in the user's language
 * using Groq Llama 3.3 with automatic fallback to Gemini 2.5 Flash.
 */
async function generateVoiceReply({ transcript, language = 'en', profileId = null }) {
  const targetLang = bhashiniService.normalizeLang(language);
  let medContext = 'No active medications scheduled.';

  if (profileId) {
    try {
      const [reminders, legacyMeds, userDoc] = await Promise.all([
        Reminder.find({ userId: profileId }).limit(10).catch(() => []),
        Medication.find({ userId: profileId, isArchived: false }).limit(10).catch(() => []),
        User.findById(profileId).select('name healthPassport.allergies').catch(() => null)
      ]);

      const slots = [
        ...reminders.map(r => `${r.medicationName} (${r.dosage}) at ${r.timeString}`),
        ...legacyMeds.map(m => `${m.medicationName} at ${m.scheduledTime}`)
      ];
      if (slots.length > 0) {
        medContext = slots.join('; ');
      }
      if (userDoc?.healthPassport?.allergies && userDoc.healthPassport.allergies !== 'None') {
        medContext += ` | Known Allergies: ${userDoc.healthPassport.allergies}`;
      }
    } catch (dbErr) {
      console.warn('[VoiceLanguageService] Context lookup skipped:', dbErr.message);
    }
  }

  const langLabel = targetLang === 'kn' ? 'Kannada (ಕನ್ನಡ)' : targetLang === 'hi' ? 'Hindi (हिंदी)' : 'English';

  const systemPrompt = `You are Aarogya AI, a caring voice health companion for rural patients and caregivers in India.
Active medication context: [${medContext}]

Rules:
1. Reply in simple, clear, everyday ${langLabel} script so a non-literate user listening to audio understands easily.
2. Keep the response to 1-2 short, conversational sentences with NO markdown asterisks, bullet lists, or prefixes.
3. Spell medical units phonetically in the target script when speaking Kannada or Hindi (e.g. 500 ಎಂಜಿ / 500 एमजी).
4. Do not diagnose or replace a doctor; remind gently to consult a doctor for urgent symptoms.`;

  // Try Groq Llama 3.3 first
  if (groq) {
    for (const model of GROQ_LLM_MODELS) {
      try {
        const res = await groq.chat.completions.create({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: transcript }
          ],
          temperature: 0.25
        });
        const text = res.choices?.[0]?.message?.content?.trim();
        if (text) return { replyText: text, llmProvider: `groq:${model}` };
      } catch (err) {
        console.warn(`[VoiceLanguageService] Groq ${model} failed:`, err.message);
      }
    }
  }

  // Fallback to Gemini
  if (gemini) {
    for (const model of GEMINI_LLM_MODELS) {
      try {
        const res = await gemini.models.generateContent({
          model,
          contents: `${systemPrompt}\n\nUser: ${transcript}`
        });
        const text = res?.text?.trim();
        if (text) return { replyText: text, llmProvider: `gemini:${model}` };
      } catch (err) {
        console.warn(`[VoiceLanguageService] Gemini ${model} failed:`, err.message);
      }
    }
  }

  throw new Error('All voice LLM providers are temporarily unavailable.');
}

/**
 * Synthesize speech audio via Bhashini TTS, falling back cleanly to browser TTS.
 */
async function synthesizeVoice({ text, language = 'en' }) {
  const mode = getVoiceProviderMode();
  if (mode !== 'fallback' && bhashiniService.isConfigured() && process.env.BHASHINI_TTS_SERVICE_ID) {
    try {
      return await bhashiniService.synthesizeSpeech({ text, language });
    } catch (err) {
      console.warn('[VoiceLanguageService] Bhashini TTS failed, falling back to browser TTS:', err.message);
    }
  }

  return {
    audioBase64: null,
    mimeType: null,
    language: bhashiniService.normalizeLang(language),
    provider: 'browser-tts'
  };
}

module.exports = {
  getVoiceProviderMode,
  getVoiceProviderStatus,
  transcribeSpeech,
  generateVoiceReply,
  synthesizeVoice
};
