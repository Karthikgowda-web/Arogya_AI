import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { IconMicrophone } from '@tabler/icons-react';
import { API_BASE_URL } from '../config';

export default function VoiceAssistantScreen({ userId }) {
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
          const res = await axios.post(`${API_BASE_URL}/voice/chat`, { 
            profileId: userId, 
            message: speechToTextResult 
          });

          const aiReply = res.data.aiTextResponse || res.data.replyText;
          setCaption(`AI: "${aiReply}"`);
          setStatusText('Speaking...');

          // Speak back the response aloud via Web Speech Synthesis Engine
          const utterance = new SpeechSynthesisUtterance(aiReply);
          
          let detectedLang = 'en-IN';
          if (/[\\u0C80-\\u0CFF]/.test(aiReply)) detectedLang = 'kn-IN';
          else if (/[\\u0900-\\u097F]/.test(aiReply)) detectedLang = 'hi-IN';
          utterance.lang = detectedLang;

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

  const QUICK_PROMPTS = [
    "What is my latest blood report?",
    "Remind me to take my pills at 8 PM",
    "Any drug interactions?"
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#063D28] p-6 pb-24 relative overflow-hidden">
      
      <h2 className="text-white text-2xl font-bold mb-2 z-10">Ask Arogya</h2>
      <p className="text-[#9FE1CB] text-sm mb-12 text-center px-4 z-10">Instant medical answers powered by your history</p>

      {/* Pulsing Visual Interactive Centerpiece */}
      <div className="relative flex items-center justify-center w-48 h-48 mb-12 z-10">
        {isListening && (
          <>
            <div className="absolute w-full h-full rounded-full bg-[#1D9E75]/40 animate-ping duration-1000" />
            <div className="absolute w-40 h-40 rounded-full bg-[#1D9E75]/60 animate-pulse duration-700" />
          </>
        )}
        <button
          onClick={handleVoiceInteraction}
          className={`w-28 h-28 rounded-full flex items-center justify-center text-white text-4xl shadow-2xl transition-all duration-300 z-10 ${
            isListening ? 'bg-red-500 scale-105 shadow-red-500/50' : 'bg-[#1D9E75] hover:bg-[#15805E] shadow-[#1D9E75]/50'
          }`}
        >
          {isListening ? '🛑' : <IconMicrophone size={42} />}
        </button>
      </div>

      <p className="text-[#5DCAA5] font-semibold text-[16px] tracking-wide mb-6 transition-all z-10">{statusText}</p>

      {/* Real-time speech caption text stream feedback window box */}
      {caption && (
        <div className="w-full max-w-sm bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 mt-4 text-center animate-in fade-in zoom-in-95 duration-200 z-10">
          <p className="text-sm text-white font-medium leading-relaxed italic">{caption}</p>
        </div>
      )}

      {/* Quick Prompts */}
      {!caption && !isListening && (
        <div className="flex flex-wrap justify-center gap-3 mt-8 z-10 max-w-md">
          {QUICK_PROMPTS.map((prompt, index) => (
            <div key={index} className="bg-white/10 border border-white/20 rounded-full px-4 py-2 text-white/80 text-xs font-medium cursor-pointer hover:bg-white/20 transition-colors">
              {prompt}
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
