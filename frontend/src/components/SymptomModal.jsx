import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, X, Loader2, Play, Square, MessageSquareHeart, Stethoscope, ClipboardCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '../config';

const SymptomModal = ({ isOpen, onClose }) => {
  const { t, i18n } = useTranslation();
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, recording, processing, result
  const [result, setResult] = useState(null);
  const [textInput, setTextInput] = useState("");
  const [showTextInput, setShowTextInput] = useState(false);
  const [volume, setVolume] = useState(0);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const handleTextSubmit = async () => {
    if (!textInput.trim()) return;
    setStatus('processing');
    try {
      const token = localStorage.getItem('aarogya_token');
      const headers = { 
        'Content-Type': 'application/json',
        'Accept-Language': i18n.language,
        'X-User-Language': i18n.language
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/analyze-text`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ text: textInput })
      });
      const data = await response.json();
      setResult(data);
      setStatus('result');
      setTextInput("");
      setShowTextInput(false);
    } catch (err) {
      console.error(err);
      alert("Failed to analyze text.");
      setStatus('idle');
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Setup Volume Meter
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') await audioContext.resume();
      
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 512; // Increased for better sensitivity
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        // Use a more sensitive calculation
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        // Boost the visual feedback
        setVolume(average * 2); 
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();

      // Setup Recorder
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        console.log("Recorded Audio Size:", audioBlob.size, "bytes");
        if (audioBlob.size < 1000) {
          alert("Audio recording was too short or silent. Please check your mic.");
          setStatus('idle');
          return;
        }
        sendAudioToBackend(audioBlob);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setStatus('recording');
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access denied. Please check your browser permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
      setIsRecording(false);
      setStatus('processing');
      setVolume(0);
    }
  };

  const sendAudioToBackend = async (blob) => {
    const formData = new FormData();
    formData.append('audio', blob, 'recording.webm');

    try {
      const token = localStorage.getItem('aarogya_token');
      const headers = {
        'Accept-Language': i18n.language,
        'X-User-Language': i18n.language
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/transcribe`, {
        method: 'POST',
        headers,
        body: formData,
      });

      const data = await response.json();
      
      // Robust Parsing for Analysis
      let processedAnalysis = data.analysis;
      if (typeof processedAnalysis === 'string') {
        try {
          processedAnalysis = JSON.parse(processedAnalysis);
        } catch (e) {
          console.warn("Analysis was a string but not valid JSON, using as is.");
        }
      }

      // Logic: Only update if the new data has a meaningful diagnosis
      const isNewDataMeaningful = 
        processedAnalysis?.diagnosis && 
        processedAnalysis.diagnosis !== 'Analyzing...' && 
        processedAnalysis.diagnosis !== 'Awaiting more information...' &&
        !processedAnalysis.diagnosis.toLowerCase().includes('none');

      if (isNewDataMeaningful || !result) {
        setResult(data);
      }
      setStatus('result');
    } catch (err) {
      console.error("Error uploading audio:", err);
      setStatus('idle');
      alert("Failed to analyze symptoms. Please check your connection and try again.");
    }
  };

  const testFever = () => {
    setResult({
      transcript: "I have a high fever",
      encounterId: "mock_123",
      analysis: {
        symptoms: "Fever",
        suggestion: "Rest and hydrate",
        keywords: ["Fever"]
      }
    });
    setStatus('result');
  };

  const resetSession = async () => {
    try {
      const token = localStorage.getItem('aarogya_token');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      await fetch(`${API_BASE_URL}/reset`, { 
        method: 'POST',
        headers
      });
      setStatus('idle');
      setResult(null);
      setIsRecording(false);
      alert("Conversation history cleared. Starting a fresh analysis.");
    } catch (err) {
      console.error("Failed to reset session:", err);
    }
  };

  const reset = () => {
    setStatus('idle');
    setResult(null);
    setIsRecording(false);
  };

  const [isDebug, setIsDebug] = useState(false);

  // ... (rest of the state and functions)

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-full max-w-lg bg-brand-cream rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/20 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="px-8 py-6 flex justify-between items-center bg-[#3B52A1] text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl">
                  <MessageSquareHeart size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold tracking-tight leading-none">Speak Symptoms</h3>
                  <button 
                    onClick={() => setIsDebug(!isDebug)}
                    className={`text-[10px] uppercase tracking-widest font-bold mt-1 transition-colors ${isDebug ? 'text-red-300' : 'text-white/40 hover:text-white'}`}
                  >
                    {isDebug ? 'Debug Mode Active' : 'Enable Debug Mode'}
                  </button>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-8 flex-1 overflow-y-auto custom-scrollbar">
              {status === 'idle' && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
                  {!showTextInput ? (
                    <>
                      <div className="w-24 h-24 rounded-full bg-[#3B52A1]/10 flex items-center justify-center mx-auto">
                        <Mic size={40} className="text-[#3B52A1]" />
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-xl font-bold text-[#3B52A1]">Ready to listen</h4>
                        <p className="text-[#3B52A1]/60 text-sm">Tell me how you're feeling today.</p>
                      </div>
                      <div className="flex flex-col gap-3 w-full">
                        <button
                          onClick={startRecording}
                          className="px-8 py-4 bg-[#3B52A1] text-white rounded-2xl font-bold shadow-lg shadow-[#3B52A1]/20 hover:bg-[#3B52A1]/90 transition-all flex items-center justify-center gap-2 mx-auto w-full"
                        >
                          <Play size={20} />
                          Start Speaking
                        </button>
                        <button
                          onClick={() => setShowTextInput(true)}
                          className="text-sm font-bold text-[#3B52A1]/60 hover:text-[#3B52A1] transition-colors flex items-center justify-center gap-2"
                        >
                          <MessageSquareHeart size={16} />
                          Or type your symptoms instead
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="w-full space-y-4">
                      <div className="text-left space-y-2">
                        <label className="text-xs font-bold text-[#3B52A1]/40 uppercase tracking-widest ml-1">Type Symptoms</label>
                        <textarea
                          value={textInput}
                          onChange={(e) => setTextInput(e.target.value)}
                          placeholder="e.g. I have a severe headache and fever..."
                          className="w-full p-5 rounded-3xl bg-white border-2 border-[#3B52A1]/10 focus:border-[#3B52A1]/30 outline-none text-[#3B52A1] placeholder-[#3B52A1]/20 min-h-[120px] resize-none"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowTextInput(false)}
                          className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-bold hover:bg-gray-200 transition-all"
                        >
                          Back
                        </button>
                        <button
                          onClick={handleTextSubmit}
                          className="flex-[2] py-4 bg-[#3B52A1] text-white rounded-2xl font-bold shadow-lg shadow-[#3B52A1]/20 hover:bg-[#3B52A1]/90 transition-all"
                        >
                          Analyze Now
                        </button>
                      </div>
                    </div>
                  )}
                  
                  <button 
                    onClick={testFever}
                    className="text-xs text-[#3B52A1]/40 hover:text-[#3B52A1] transition-colors"
                  >
                    (Diagnostic Test)
                  </button>
                </div>
              )}

              {/* ... recording and processing states ... */}
              {status === 'recording' && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-8">
                  <div className="relative flex items-center justify-center h-32">
                    <motion.div
                      animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0.2, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute w-24 h-24 rounded-full bg-red-500/20"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                      className="relative z-10 w-16 h-16 rounded-full bg-red-500 flex items-center justify-center shadow-lg shadow-red-500/40 text-white"
                    >
                      <Mic size={32} />
                    </motion.div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xl font-bold text-[#3B52A1]">Listening...</h4>
                    <div className="flex gap-1 justify-center items-end h-10">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ 
                            height: Math.max(8, (volume / 255) * 40 * (Math.random() * 0.5 + 0.5)) 
                          }}
                          className="w-1.5 bg-red-500 rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={stopRecording}
                    className="px-8 py-4 bg-red-500 text-white rounded-2xl font-bold shadow-lg shadow-red-500/20 hover:bg-red-600 transition-all flex items-center gap-2 mx-auto"
                  >
                    <Square size={20} />
                    Stop Recording
                  </button>
                </div>
              )}

              {status === 'processing' && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
                  <div className="relative h-24 w-24 mx-auto">
                    <Loader2 size={48} className="text-[#3B52A1] animate-spin absolute inset-0 m-auto" />
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 rounded-full border-4 border-t-[#3B52A1] border-r-transparent border-b-transparent border-l-transparent"
                    />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xl font-bold text-[#3B52A1]">
                      {result?.encounterId ? 'Saving to Medical History...' : 'Analyzing Symptoms'}
                    </h4>
                    <p className="text-[#3B52A1]/60 text-sm">Aarogya + is processing your input...</p>
                  </div>
                </div>
              )}

              {status === 'result' && result && (
                <div className="w-full space-y-6 text-left">
                  {/* Transcript Section */}
                  <div className="p-4 rounded-2xl bg-[#3B52A1]/5 border border-[#3B52A1]/10">
                    <p className="text-xs font-bold text-[#3B52A1]/40 uppercase tracking-widest mb-1">Your Voice</p>
                    <p className="text-[#3B52A1] font-medium italic">
                      {(() => {
                        const text = result.transcript || 'No audio detected';
                        const keywords = result.analysis?.keywords || [];
                        if (keywords.length === 0) return `"${text}"`;
                        
                        let highlightedText = `"${text}"`;
                        keywords.forEach(keyword => {
                          const regex = new RegExp(`(${keyword})`, 'gi');
                          highlightedText = highlightedText.replace(regex, '<b class="text-[#3B52A1] font-extrabold underline decoration-2 underline-offset-4">$1</b>');
                        });
                        
                        return <span dangerouslySetInnerHTML={{ __html: highlightedText }} />;
                      })()}
                    </p>
                  </div>
                  
                  {/* AI Analysis Cards */}
                  <div className="space-y-4">
                    {/* Diagnosis Card */}
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-6 rounded-[2rem] bg-white border-2 border-[#3B52A1]/20 shadow-md relative overflow-hidden"
                    >
                      {result.encounterId && (
                        <motion.div 
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="absolute top-4 right-6 flex items-center gap-1 text-[10px] font-bold text-[#87A96B] bg-[#87A96B]/10 px-2 py-1 rounded-full"
                        >
                          <ClipboardCheck size={12} />
                          CLINICAL RECORD SAVED
                        </motion.div>
                      )}
                      <div className="flex items-center gap-2 text-[#3B52A1] font-bold mb-2">
                        <Stethoscope size={22} className="text-[#3B52A1]" />
                        <span className="text-lg">Dr. Aarogya's Diagnosis</span>
                      </div>
                      <p className="text-[#3B52A1] font-bold text-base mb-3 leading-tight">
                        {result.analysis?.diagnosis || 'Analyzing condition...'}
                      </p>
                      <div className="h-px bg-[#3B52A1]/10 w-full mb-3" />
                      <p className="text-[#3B52A1]/70 text-sm leading-relaxed italic">
                        {result.analysis?.symptoms || 'Processing symptoms...'}
                      </p>
                    </motion.div>

                    {/* Medications Card */}
                    {result.analysis?.medications && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="p-6 rounded-[2rem] bg-[#EBF0FF] border-2 border-[#3B52A1]/10 shadow-sm"
                      >
                        <div className="flex items-center gap-2 text-[#3B52A1] font-bold mb-2">
                          <div className="p-1.5 bg-[#3B52A1] text-white rounded-lg">
                            <ClipboardCheck size={18} />
                          </div>
                          Suggested Medications
                        </div>
                        <p className="text-[#3B52A1]/90 text-sm font-medium leading-relaxed">
                          {result.analysis.medications}
                        </p>
                      </motion.div>
                    )}

                    {/* Lifestyle Card */}
                    {result.analysis?.lifestyle && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="p-6 rounded-[2rem] bg-[#F0F4F1] border-2 border-[#87A96B]/20 shadow-sm"
                      >
                        <div className="flex items-center gap-2 text-[#2D4A22] font-bold mb-2">
                          <MessageSquareHeart size={20} />
                          Lifestyle & Recovery
                        </div>
                        <p className="text-[#2D4A22]/90 text-sm font-medium leading-relaxed">
                          {result.analysis.lifestyle}
                        </p>
                      </motion.div>
                    )}
                    
                    <p className="text-[10px] text-center text-gray-400 mt-2 px-4 uppercase tracking-tighter">
                      Disclaimer: This is an AI analysis. Always consult a real medical professional for serious conditions.
                    </p>
                  </div>

                  {/* Debug Panel */}
                  {isDebug && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-4 rounded-xl bg-gray-900 text-green-400 font-mono text-[10px] overflow-x-auto"
                    >
                      <p className="text-white/40 mb-2 border-b border-white/10 pb-1">RAW SESSION BUFFER (FULL):</p>
                      {result.fullSessionText || result.transcript || 'Buffer empty'}
                    </motion.div>
                  )}

                  <div className="flex flex-col gap-3 mt-4">
                    <button
                      onClick={reset}
                      className="w-full py-4 bg-[#3B52A1] text-white rounded-2xl font-bold shadow-xl shadow-[#3B52A1]/30 hover:bg-[#3B52A1]/90 transition-all transform active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Mic size={20} />
                      Keep Speaking
                    </button>
                    <button
                      onClick={resetSession}
                      className="w-full py-3 bg-red-50 text-red-500 rounded-xl font-bold border border-red-100 hover:bg-red-100 transition-all transform active:scale-95 flex items-center justify-center gap-2 text-xs"
                    >
                      <X size={16} />
                      Reset Session & Clear History
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default SymptomModal;
