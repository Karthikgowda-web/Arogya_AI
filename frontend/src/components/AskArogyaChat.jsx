import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, User, Bot, Loader2, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../config';

export default function AskArogyaChat() {
  const [messages, setMessages] = useState([
    { role: 'system', content: "Hello! I am Aarogya AI. I have full access to your clinical manuals, lab value ranges, and coding guidelines. How can I help you today?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endOfMessagesRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Map history excluding the very first system greeting and removing UI-only keys
      const history = messages.slice(1).map(m => ({ role: m.role === 'system' ? 'assistant' : m.role, content: m.content }));
      
      const response = await axios.post(`${API_BASE_URL}/chat/ask-arogya`, {
        message: userMessage.content,
        activePrescriptions: "None currently active", // Added prescription context placeholder
        history
      });

      const data = response.data;
      
      let finalContent = data.answer;
      if (data.sources && data.sources.length > 0) {
        finalContent += `\n\n**Sources:** *${data.sources.join(', ')}*`;
      }

      setMessages(prev => [...prev, { role: 'assistant', content: finalContent }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: "Connection issue. I am temporarily unable to reach the clinical knowledge base. Please try again shortly." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[80vh] w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden mt-6">
      
      {/* Header */}
      <div className="bg-[#0A4D3C] text-white p-5 flex items-center justify-between shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="bg-white p-2 rounded-full shadow-sm text-[#0A4D3C]">
            <BookOpen size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold font-fraunces">Ask Arogya</h2>
            <p className="text-xs text-green-100 opacity-90 font-medium tracking-wide uppercase mt-0.5">Clinical Manual & RAG Database</p>
          </div>
        </div>
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
        {messages.map((msg, idx) => (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={idx} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              
              {/* Avatar */}
              <div className="flex-shrink-0">
                {msg.role === 'user' ? (
                  <div className="w-10 h-10 rounded-full bg-[#1D9E75] flex items-center justify-center text-white shadow-md">
                    <User size={20} />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#0D1F1A] flex items-center justify-center text-white shadow-md">
                    <Bot size={20} />
                  </div>
                )}
              </div>

              {/* Message Bubble */}
              <div className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-[#1D9E75] text-white rounded-tr-none' 
                  : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
              }`}>
                {/* Render Markdown cleanly without external deps for now, splitting on newlines */}
                {msg.content.split('\n').map((line, i) => {
                  if (line.startsWith('**Sources:**')) {
                    return <span key={i} className="block mt-2 text-xs italic text-slate-500">{line.replace(/\*/g, '')}</span>
                  }
                  return <p key={i} className="min-h-[1rem]">{line}</p>
                })}
              </div>

            </div>
          </motion.div>
        ))}
        
        {loading && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[80%]">
              <div className="w-10 h-10 rounded-full bg-[#0D1F1A] flex items-center justify-center text-white shadow-md">
                <Bot size={20} />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-none bg-white border border-gray-100 shadow-sm flex items-center">
                <Loader2 size={20} className="animate-spin text-[#1D9E75]" />
                <span className="ml-3 text-sm text-gray-500 font-medium">Scanning clinical manuals...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={endOfMessagesRef} />
      </div>

      {/* Input Form */}
      <div className="p-4 bg-white border-t border-gray-100">
        <form onSubmit={sendMessage} className="flex gap-3 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about lab ranges, coding guidelines, or medical advice..."
            className="flex-1 border border-gray-200 rounded-xl px-5 py-4 text-sm text-gray-900 placeholder-gray-500 bg-white focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/50 focus:border-[#1D9E75] transition-all shadow-inner"
            disabled={loading}
          />
          <button 
            type="submit"
            disabled={loading || !input.trim()}
            className="absolute right-2 top-2 bottom-2 bg-[#0A4D3C] hover:bg-[#0D1F1A] disabled:opacity-50 text-white rounded-lg px-6 flex items-center justify-center transition-colors shadow-md"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
          </button>
        </form>
      </div>

    </div>
  );
}
