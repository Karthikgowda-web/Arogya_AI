import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const NativeVoiceAgent = ({ profileContextId }) => {
  const [sessionStatus, setSessionStatus] = useState('disconnected'); // disconnected, active, processing
  const [transcript, setTranscript] = useState('');
  const [agentReply, setAgentReply] = useState('');
  const [systemMessage, setSystemMessage] = useState('');
  const recognitionRef = useRef(null);
  const mediaStreamRef = useRef(null);

  // Pre-warm the native browser voices cache asynchronously to prevent initial empty array bugs
  useEffect(() => {
    const loadVoices = () => {
      window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const handleToggleCall = async () => {
    if (sessionStatus === 'active') {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setSessionStatus('disconnected');
      return;
    }

    setSystemMessage(''); // clear previous errors
    setAgentReply(''); // clear previous reply

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
      } else {
        throw new Error("Your browser does not support audio input.");
      }
    } catch (err) {
      console.error("Microphone access failed:", err);
      setSystemMessage(`Microphone access failed: ${err.message}. Please check permissions.`);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setSystemMessage("Your browser does not support Speech Recognition. Please use Google Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    
    recognition.continuous = false;
    recognition.interimResults = true; 
    recognition.lang = 'en-IN';

    recognition.onstart = () => {
      setSessionStatus('active');
      setTranscript(''); 
    };

    recognition.onresult = async (event) => {
      let currentTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        currentTranscript += event.results[i][0].transcript;
      }
      
      setTranscript(currentTranscript);

      if (event.results[0].isFinal) {
        setSessionStatus('processing'); 

        try {
          // Send to the Gemini Voice API route on the explicit Express backend port
          const response = await axios.post(`${API_BASE_URL}/voice/chat`, { 
            message: currentTranscript, 
            profileId: profileContextId 
          });

          // Extract response from the Gemini route
          let replyText = response.data.aiTextResponse || response.data.replyText || response.data.message;
          if (typeof replyText === 'string') {
            // Dynamically detect script to set the correct language for the utterance
            let detectedSpeechLang = 'en-IN';
            if (/[\u0C80-\u0CFF]/.test(replyText)) {
              detectedSpeechLang = 'kn-IN'; // Kannada script block
              // Strip stray Latin characters and parentheses so an English voice profile is never triggered
              replyText = replyText.replace(/[a-zA-Z()]/g, '').trim();
            } else if (/[\u0900-\u097F]/.test(replyText)) {
              detectedSpeechLang = 'hi-IN'; // Devanagari (Hindi) script block
              replyText = replyText.replace(/[a-zA-Z()]/g, '').trim();
            }

            setAgentReply(replyText);
            const utterance = new SpeechSynthesisUtterance(replyText);
            
            // Enforce the active language configuration explicitly
            utterance.lang = detectedSpeechLang; 

            // Retrieve the full dictionary of native OS voices installed on the user's device
            const availableVoices = window.speechSynthesis.getVoices();

            // Filter array to find a voice object where 'voice.lang' starts with or includes target prefix ('kn' or 'hi')
            const targetPrefix = detectedSpeechLang.split('-')[0];
            let matchedVoice = availableVoices.find(voice => 
              voice.lang.toLowerCase().includes(targetPrefix) || voice.lang.toLowerCase().startsWith(targetPrefix)
            );

            // Fallback check searching the 'voice.name' property
            if (!matchedVoice) {
              matchedVoice = availableVoices.find(voice => {
                const nameStr = voice.name.toLowerCase();
                if (detectedSpeechLang === 'kn-IN') return nameStr.includes('kannada') || nameStr.includes('india');
                if (detectedSpeechLang === 'hi-IN') return nameStr.includes('hindi') || nameStr.includes('india');
                return nameStr.includes('english');
              });
            }

            if (matchedVoice) {
              utterance.voice = matchedVoice;
              console.log(`🎙️ [Speak Sync Success] Bound native device voice: ${matchedVoice.name}`);
            } else {
              console.warn(`⚠️ [Speak Sync Fallback] No explicit voice pack found for ${detectedSpeechLang}, using system default.`);
            }

            // Flush the browser audio buffer completely to prevent queuing lockups
            if (window.speechSynthesis.speaking) {
              window.speechSynthesis.cancel();
            }

            // Speak the multi-lingual script out loud
            window.speechSynthesis.speak(utterance);
          }
        } catch (error) {
          console.error("Error communicating with backend:", error);
          setSystemMessage("Failed to get response from server. Check if backend is running.");
        } finally {
          setSessionStatus('disconnected');
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
          }
        }
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech') {
        console.warn("Speech recognition: No speech detected.");
        setSystemMessage("Still not hearing anything. Check if your microphone hardware is muted.");
      } else if (event.error === 'network') {
        console.error("Speech recognition error: network");
        setSystemMessage("Network error. The browser's dictation service couldn't reach the internet.");
      } else {
        console.error("Speech recognition error:", event.error);
        setSystemMessage(`Speech recognition stopped: ${event.error}`);
      }
      setSessionStatus('disconnected');
      
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };

    recognition.onend = () => {
      setSessionStatus((prev) => prev === 'active' ? 'disconnected' : prev);
      
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.error("Failed to start recognition:", e);
      setSessionStatus('disconnected');
    }
  };

  return (
    <>
      {/* Fixed Floating Action Button Layout */}
      <div className="fixed bottom-24 right-6 z-[999] flex flex-col items-end pointer-events-none">
        
        {/* Minimalist Overlay Text Bubbles */}
        {(transcript || agentReply) && (
          <div className="mb-4 flex flex-col items-end gap-3 max-w-[280px] pointer-events-auto">
            {transcript && (
              <div className="bg-white/90 backdrop-blur-md px-4 py-3 rounded-2xl rounded-br-sm shadow-sm border border-gray-100 text-right">
                <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-1 font-bold">You Said</p>
                <p className="text-sm text-gray-800 leading-snug">{transcript}</p>
              </div>
            )}
            
            {agentReply && (
              <div className="bg-[#063D28]/95 backdrop-blur-md px-4 py-3 rounded-2xl rounded-br-sm shadow-lg border border-[#063D28]">
                <p className="text-[10px] uppercase tracking-wider text-green-200 mb-1 font-bold">Aarogya Agent</p>
                <p className="text-sm text-white leading-snug">{agentReply}</p>
              </div>
            )}
          </div>
        )}

        {/* Error State Bubble */}
        {systemMessage && (
          <div className="mb-4 bg-red-500/90 backdrop-blur-md px-4 py-3 rounded-2xl rounded-br-sm shadow-md border border-red-600 max-w-[280px] pointer-events-auto">
             <p className="text-xs text-white leading-snug">{systemMessage}</p>
          </div>
        )}

        {/* Floating Action Button (FAB) */}
        <div className="relative flex items-center justify-center w-16 h-16 pointer-events-auto">
          {/* Active Glow Animations */}
          {sessionStatus === 'active' && (
            <div className="absolute w-full h-full rounded-full bg-red-500/40 animate-ping" />
          )}
          {sessionStatus === 'processing' && (
            <div className="absolute w-full h-full rounded-full border-4 border-t-[#063D28] border-r-transparent border-b-[#063D28] border-l-transparent animate-spin opacity-50" />
          )}

          <button
            onClick={handleToggleCall}
            className={`relative w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl shadow-xl transition-all duration-300 z-10 ${
              sessionStatus === 'active' 
                ? 'bg-red-500 hover:bg-red-600 scale-105 shadow-red-500/40' 
                : sessionStatus === 'processing'
                ? 'bg-yellow-500 cursor-wait shadow-yellow-500/40'
                : 'bg-[#063D28] hover:bg-[#042B1C] shadow-[#063D28]/40'
            }`}
            disabled={sessionStatus === 'processing'}
          >
            {sessionStatus === 'active' ? '🛑' : sessionStatus === 'processing' ? '⏳' : '🎤'}
          </button>
        </div>
      </div>
    </>
  );
};

export default NativeVoiceAgent;
