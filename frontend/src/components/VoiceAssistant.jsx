import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

export default function VoiceAssistant({ userId }) {
  const [isListening, setIsListening] = useState(false);
  const [statusText, setStatusText] = useState('Tap the mic to start speaking');
  const [caption, setCaption] = useState('');

  const recognitionRef = useRef(null);
  const synthesisRef = useRef(window.speechSynthesis);

  useEffect(() => {
    // Initialize Web Speech Recognition Engine natively
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recog = new SpeechRecognition();
      recog.continuous = false;
      recog.interimResults = false;
      recog.lang = 'en-IN'; // Optimized for regional pronunciations and accents

      recog.onstart = () => {
        setIsListening(true);
        setStatusText('Listening to your voice...');
        synthesisRef.current.cancel(); // Mute AI instantly if user interrupts
      };

      recog.onresult = async (event) => {
        const speechToTextResult = event.results[0][0].transcript;
        setCaption(`You: "${speechToTextResult}"`);
        setStatusText('Thinking...');

        try {
          // Forward raw audio transcript to our context-aware Gemini API route
          const res = await axios.post('/api/voice/chat', { 
            userId, 
            userSpokenText: speechToTextResult 
          });

          const aiReply = res.data.aiTextResponse;
          setCaption(`AI: "${aiReply}"`);
          setStatusText('Speaking...');

          // Speak back the response aloud via Web Speech Synthesis Engine
          const utterance = new SpeechSynthesisUtterance(aiReply);
          utterance.rate = 1.0;
          utterance.pitch = 1.0;

          utterance.onend = () => {
            setStatusText('Connected. Tap to speak again.');
          };

          synthesisRef.current.speak(utterance);
        } catch (err) {
          setStatusText('Error processing voice query.');
        }
      };

      recog.onerror = () => setStatusText('Speech not recognized. Please try again.');
      recog.onend = () => setIsListening(false);
      recognitionRef.current = recog;
    } else {
      setStatusText('Voice API not supported on this browser.');
    }
  }, [userId]);

  const handleVoiceInteraction = () => {
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] bg-[#F7FAF8] p-6 rounded-3xl border border-[#E2EDE7] max-w-sm mx-auto shadow-sm">
      <h2 className="text-[#063D28] text-xl font-bold mb-1">Voice Health Assistant</h2>
      <p className="text-gray-400 text-xs mb-8 text-center px-4">Instant answers powered by your prescription history</p>

      {/* Pulsing Visual Interactive Centerpiece */}
      <div className="relative flex items-center justify-center w-40 h-40 mb-8">
        {isListening && (
          <>
            <div className="absolute w-full h-full rounded-full bg-[#063D28]/10 animate-ping duration-1000" />
            <div className="absolute w-32 h-32 rounded-full bg-[#063D28]/20 animate-pulse duration-700" />
          </>
        )}
        <button
          onClick={handleVoiceInteraction}
          className={`w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl shadow-xl transition-all duration-300 z-10 ${
            isListening ? 'bg-red-500 scale-105' : 'bg-[#063D28] hover:bg-[#042B1C]'
          }`}
        >
          {isListening ? '🛑' : '🎙️'}
        </button>
      </div>

      <p className="text-[#063D28] font-semibold text-[14px] tracking-wide mb-2 transition-all">{statusText}</p>

      {/* Real-time speech caption text stream feedback window box */}
      {caption && (
        <div className="w-full bg-white border border-[#E2EDE7] rounded-xl p-3 mt-2 text-left animate-in fade-in duration-200">
          <p className="text-xs text-gray-600 font-medium leading-relaxed italic">{caption}</p>
        </div>
      )}
    </div>
  );
}
