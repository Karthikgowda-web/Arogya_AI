const axios = require('axios');

const DEFAULT_COMPUTE_ENDPOINT =
  process.env.BHASHINI_COMPUTE_ENDPOINT ||
  'https://dhruva-api.bhashini.gov.in/services/inference/pipeline';

const DEFAULT_TIMEOUT_MS = Number(process.env.BHASHINI_TIMEOUT_MS || 12000);

const LANG_MAP = {
  en: 'en',
  kn: 'kn',
  hi: 'hi',
  ta: 'ta',
  te: 'te'
};

function normalizeLang(lang) {
  const code = String(lang || 'en').trim().toLowerCase().slice(0, 2);
  return LANG_MAP[code] || 'en';
}

function isConfigured() {
  return Boolean(
    process.env.BHASHINI_INFERENCE_API_KEY &&
      (process.env.BHASHINI_ASR_SERVICE_ID ||
        process.env.BHASHINI_NMT_SERVICE_ID ||
        process.env.BHASHINI_TTS_SERVICE_ID)
  );
}

function buildAuthHeaders() {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  };
  if (process.env.BHASHINI_INFERENCE_API_KEY) {
    headers.Authorization = process.env.BHASHINI_INFERENCE_API_KEY;
  }
  if (process.env.BHASHINI_USER_ID) {
    headers.userID = process.env.BHASHINI_USER_ID;
  }
  if (process.env.BHASHINI_ULCA_API_KEY) {
    headers.ulcaApiKey = process.env.BHASHINI_ULCA_API_KEY;
  }
  return headers;
}

/**
 * Speech-to-Text (ASR) via Bhashini Inference Pipeline
 */
async function transcribeAudio({ audioBase64, sourceLanguage = 'kn', audioFormat = 'wav' }) {
  if (!isConfigured() || !process.env.BHASHINI_ASR_SERVICE_ID) {
    throw new Error('Bhashini ASR is not configured.');
  }
  if (!audioBase64) {
    throw new Error('Empty audio payload.');
  }

  const srcLang = normalizeLang(sourceLanguage);
  const payload = {
    pipelineTasks: [
      {
        taskType: 'asr',
        config: {
          language: { sourceLanguage: srcLang },
          serviceId: process.env.BHASHINI_ASR_SERVICE_ID,
          audioFormat,
          samplingRate: 16000
        }
      }
    ],
    inputData: {
      audio: [{ audioContent: audioBase64 }]
    }
  };

  const response = await axios.post(DEFAULT_COMPUTE_ENDPOINT, payload, {
    headers: buildAuthHeaders(),
    timeout: DEFAULT_TIMEOUT_MS
  });

  const transcript =
    response.data?.pipelineResponse?.[0]?.output?.[0]?.source?.trim() || '';

  if (!transcript) {
    throw new Error('Bhashini ASR returned an empty transcript.');
  }

  return { transcript, language: srcLang, provider: 'bhashini-asr' };
}

/**
 * Neural Machine Translation (NMT) via Bhashini Inference Pipeline
 */
async function translateText({ text, sourceLanguage = 'en', targetLanguage = 'kn' }) {
  if (!isConfigured() || !process.env.BHASHINI_NMT_SERVICE_ID) {
    throw new Error('Bhashini NMT is not configured.');
  }
  const srcLang = normalizeLang(sourceLanguage);
  const tgtLang = normalizeLang(targetLanguage);
  if (!text || srcLang === tgtLang) {
    return { translatedText: text, provider: 'bhashini-noop' };
  }

  const payload = {
    pipelineTasks: [
      {
        taskType: 'translation',
        config: {
          language: { sourceLanguage: srcLang, targetLanguage: tgtLang },
          serviceId: process.env.BHASHINI_NMT_SERVICE_ID
        }
      }
    ],
    inputData: {
      input: [{ source: text }]
    }
  };

  const response = await axios.post(DEFAULT_COMPUTE_ENDPOINT, payload, {
    headers: buildAuthHeaders(),
    timeout: DEFAULT_TIMEOUT_MS
  });

  const translatedText =
    response.data?.pipelineResponse?.[0]?.output?.[0]?.target?.trim() || '';

  if (!translatedText) {
    throw new Error('Bhashini NMT returned empty translation.');
  }

  return { translatedText, provider: 'bhashini-nmt' };
}

/**
 * Text-to-Speech (TTS) via Bhashini Inference Pipeline
 */
async function synthesizeSpeech({ text, language = 'kn', gender = 'female' }) {
  if (!isConfigured() || !process.env.BHASHINI_TTS_SERVICE_ID) {
    throw new Error('Bhashini TTS is not configured.');
  }
  if (!text || !text.trim()) {
    throw new Error('Empty text for TTS.');
  }

  const lang = normalizeLang(language);
  const payload = {
    pipelineTasks: [
      {
        taskType: 'tts',
        config: {
          language: { sourceLanguage: lang },
          serviceId: process.env.BHASHINI_TTS_SERVICE_ID,
          gender
        }
      }
    ],
    inputData: {
      input: [{ source: text.trim() }]
    }
  };

  const response = await axios.post(DEFAULT_COMPUTE_ENDPOINT, payload, {
    headers: buildAuthHeaders(),
    timeout: DEFAULT_TIMEOUT_MS
  });

  const audioBase64 =
    response.data?.pipelineResponse?.[0]?.audio?.[0]?.audioContent || '';

  if (!audioBase64) {
    throw new Error('Bhashini TTS returned empty audio.');
  }

  return {
    audioBase64,
    mimeType: 'audio/wav',
    language: lang,
    provider: 'bhashini-tts'
  };
}

module.exports = {
  isConfigured,
  normalizeLang,
  transcribeAudio,
  translateText,
  synthesizeSpeech
};
