import { useState, useRef, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api';
import { useAppContext } from '../context/AppContext';

const SPEECH_LANG_MAP = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN'
};

export function useVoicePipeline({ profileId = null, onResult } = {}) {
  const { i18n } = useTranslation();
  const { activeProfileContext, showToast } = useAppContext();

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [statusText, setStatusText] = useState('Tap the mic to speak');
  const [lastAudio, setLastAudio] = useState(null); // { audioBase64, mimeType, text, language }

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioElRef = useRef(null);

  const effectiveProfileId = activeProfileContext?._id || profileId;
  const activeLang = (i18n.language || 'en').slice(0, 2);

  const stopAllPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAllPlayback();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [stopAllPlayback]);

  const playResponseAudio = useCallback(
    (payload) => {
      if (!payload) return;
      stopAllPlayback();

      const { audioBase64, mimeType, text, language } = payload;
      setLastAudio(payload);

      if (audioBase64) {
        try {
          const audio = new Audio(`data:${mimeType || 'audio/wav'};base64,${audioBase64}`);
          audioElRef.current = audio;
          setIsPlaying(true);
          setStatusText('Speaking...');
          audio.onended = () => {
            setIsPlaying(false);
            setStatusText('Tap the mic to speak');
          };
          audio.onerror = () => {
            setIsPlaying(false);
          };
          audio.play().catch((err) => {
            console.warn('[useVoicePipeline] Audio element play blocked:', err);
            setIsPlaying(false);
          });
          return;
        } catch (err) {
          console.warn('[useVoicePipeline] Audio playback fallback to SpeechSynthesis:', err);
        }
      }

      if (text && typeof window !== 'undefined' && window.speechSynthesis) {
        const utterance = new SpeechSynthesisUtterance(text);
        const lang = (language || activeLang).slice(0, 2);
        if (/[\u0C80-\u0CFF]/.test(text)) utterance.lang = 'kn-IN';
        else if (/[\u0900-\u097F]/.test(text)) utterance.lang = 'hi-IN';
        else utterance.lang = SPEECH_LANG_MAP[lang] || 'en-IN';

        setIsPlaying(true);
        setStatusText('Speaking...');
        utterance.onend = () => {
          setIsPlaying(false);
          setStatusText('Tap the mic to speak');
        };
        utterance.onerror = () => setIsPlaying(false);
        window.speechSynthesis.speak(utterance);
      }
    },
    [activeLang, stopAllPlayback]
  );

  const replayLastAudio = useCallback(() => {
    if (lastAudio) playResponseAudio(lastAudio);
  }, [lastAudio, playResponseAudio]);

  const sendTextQuery = useCallback(
    async (text) => {
      if (!text || !text.trim()) return;
      setIsProcessing(true);
      setStatusText('Thinking...');
      try {
        const res = await api.post('/voice/chat', {
          profileId: effectiveProfileId,
          message: text.trim(),
          language: activeLang
        });
        const replyText = res.data?.replyText || res.data?.aiTextResponse || '';
        const payload = {
          transcript: text.trim(),
          replyText,
          audioBase64: res.data?.audioBase64 || null,
          mimeType: res.data?.mimeType || null,
          ttsProvider: res.data?.ttsProvider || 'browser-tts',
          language: activeLang
        };
        onResult?.(payload);
        playResponseAudio({
          audioBase64: payload.audioBase64,
          mimeType: payload.mimeType,
          text: replyText,
          language: activeLang
        });
      } catch (err) {
        console.error('[useVoicePipeline] Text voice query failed:', err);
        setStatusText('Error processing query. Please try again.');
        showToast('Voice query failed. Please retry.', 'error');
      } finally {
        setIsProcessing(false);
      }
    },
    [effectiveProfileId, activeLang, onResult, playResponseAudio, showToast]
  );

  const uploadAudioBlob = useCallback(
    async (blob) => {
      if (!blob || blob.size < 400) {
        setStatusText('No speech captured. Please speak clearly and try again.');
        showToast('Recording was empty. Please try again.', 'error');
        return;
      }

      setIsProcessing(true);
      setStatusText('Transcribing & analyzing...');

      const formData = new FormData();
      formData.append('audio', blob, `voice-${Date.now()}.webm`);
      formData.append('language', activeLang);
      if (effectiveProfileId) {
        formData.append('profileId', effectiveProfileId);
      }

      try {
        const res = await api.post('/voice/process', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
            'x-user-language': activeLang
          }
        });

        const payload = res.data;
        onResult?.(payload);
        playResponseAudio({
          audioBase64: payload.audioBase64,
          mimeType: payload.mimeType,
          text: payload.replyText,
          language: payload.language || activeLang
        });
      } catch (err) {
        console.error('[useVoicePipeline] /voice/process failed:', err);
        const msg = err.response?.data?.error || 'Voice processing failed. Please try again.';
        setStatusText(msg);
        showToast(msg, 'error');
      } finally {
        setIsProcessing(false);
      }
    },
    [activeLang, effectiveProfileId, onResult, playResponseAudio, showToast]
  );

  const startRecording = useCallback(async () => {
    stopAllPlayback();

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        chunksRef.current = [];

        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          stream.getTracks().forEach(t => t.stop());
          streamRef.current = null;
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: mimeType });
          uploadAudioBlob(blob);
        };

        recorder.start();
        setIsRecording(true);
        setStatusText('Listening... Tap again to stop');
        return;
      } catch (err) {
        console.error('[useVoicePipeline] Microphone access error:', err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setStatusText('Microphone permission denied. Please enable mic access.');
          showToast('Microphone permission denied.', 'error');
          return;
        }
      }
    }

    // Fallback to browser Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatusText('Voice recording is not supported on this browser.');
      showToast('Voice recording is not supported on this browser.', 'error');
      return;
    }

    const recog = new SpeechRecognition();
    recog.lang = SPEECH_LANG_MAP[activeLang] || 'en-IN';
    recog.interimResults = false;
    recog.onstart = () => {
      setIsRecording(true);
      setStatusText('Listening...');
    };
    recog.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript) sendTextQuery(transcript);
    };
    recog.onerror = () => {
      setIsRecording(false);
      setStatusText('Speech not recognized. Please try again.');
    };
    recog.onend = () => setIsRecording(false);
    recog.start();
  }, [activeLang, sendTextQuery, showToast, stopAllPlayback, uploadAudioBlob]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, []);

  const toggleRecording = useCallback(() => {
    if (isProcessing) return;
    if (isRecording) stopRecording();
    else startRecording();
  }, [isProcessing, isRecording, startRecording, stopRecording]);

  return {
    isRecording,
    isProcessing,
    isPlaying,
    statusText,
    lastAudio,
    toggleRecording,
    sendTextQuery,
    replayLastAudio,
    playResponseAudio,
    stopAllPlayback
  };
}
