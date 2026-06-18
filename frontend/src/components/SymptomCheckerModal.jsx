import React, { useState } from 'react';
import axios from 'axios';
import { ShieldAlert, Activity, CheckCircle, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE_URL } from '../config';

export default function SymptomCheckerModal({ isOpen, onClose }) {
  const [symptomText, setSymptomText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const analyzeSymptoms = async () => {
    if (!symptomText.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/symptoms/analyze-text`, {
        symptomText: symptomText.trim(),
        category: "prescription_qa"
      });

      setResult(response.data.data);
    } catch (err) {
      console.error(err);
      setError("Failed to reach the clinical knowledge base. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSymptomText('');
    setResult(null);
    setError(null);
  };

  const renderUrgencyBadge = (level) => {
    switch (level?.toLowerCase()) {
      case 'low':
        return <span className="px-3 py-1 bg-teal-50 text-teal-700 rounded-full text-xs font-bold border border-teal-200 uppercase tracking-wide">Low Urgency</span>;
      case 'medium':
        return <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-bold border border-amber-200 uppercase tracking-wide">Medium Urgency</span>;
      case 'high':
      case 'critical':
        return <span className="px-3 py-1 bg-rose-50 text-rose-700 rounded-full text-xs font-bold border border-rose-200 uppercase tracking-wide flex items-center gap-1"><AlertCircle size={14}/> High Urgency</span>;
      default:
        return <span className="px-3 py-1 bg-gray-50 text-gray-700 rounded-full text-xs font-bold border border-gray-200 uppercase tracking-wide">{level || "Unknown"}</span>;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4 sm:p-6 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] relative border border-gray-100"
      >
        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-colors z-10"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 p-6 sm:px-8 border-b border-gray-100">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <ShieldAlert size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 font-fraunces">Symptom Analysis</h2>
            <p className="text-sm text-gray-500 font-medium mt-1">AI-powered diagnostic triage system</p>
          </div>
        </div>

        <div className="p-6 sm:p-8 flex-1 overflow-y-auto bg-slate-50">
          <AnimatePresence mode="wait">
            
            {/* State 1: Input Form */}
            {!loading && !result && (
              <motion.div 
                key="input"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col h-full"
              >
                <div className="bg-white border-2 border-gray-200 rounded-2xl p-2 transition-colors focus-within:border-[#1D9E75] focus-within:ring-4 focus-within:ring-[#1D9E75]/10">
                  <textarea
                    value={symptomText}
                    onChange={(e) => setSymptomText(e.target.value)}
                    placeholder="Type or paste your physical symptoms here in detail (e.g., severe lower back pain, high headache since morning)..."
                    className="w-full min-h-[160px] p-4 text-gray-900 placeholder-gray-400 bg-transparent resize-none focus:outline-none text-base leading-relaxed"
                  />
                </div>
                
                {error && (
                  <div className="mt-4 p-4 bg-rose-50 border border-rose-100 rounded-xl flex gap-3 text-rose-700">
                    <AlertCircle size={20} className="shrink-0" />
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                )}

                <div className="mt-6 sm:mt-8">
                  <button 
                    onClick={analyzeSymptoms}
                    disabled={!symptomText.trim()}
                    className="w-full py-4 bg-[#1D9E75] hover:bg-[#16805D] text-white font-bold rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 text-lg"
                  >
                    <Activity size={22} />
                    Analyze Symptoms
                  </button>
                </div>
              </motion.div>
            )}

            {/* State 2: Loading Loop */}
            {loading && (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-20 text-center"
              >
                <div className="relative mb-6">
                  <div className="w-24 h-24 border-4 border-slate-100 rounded-full"></div>
                  <div className="w-24 h-24 border-4 border-[#1D9E75] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
                  <ShieldAlert className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[#1D9E75]" size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Analyzing Symptoms</h3>
                <p className="text-slate-500 font-medium max-w-sm animate-pulse">Querying clinical knowledge registers...</p>
              </motion.div>
            )}

            {/* State 3: Results Dashboard */}
            {!loading && result && (
              <motion.div 
                key="results"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Condition Card */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-[#1D9E75]"></div>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Primary Condition Detected</p>
                      <h3 className="text-xl sm:text-2xl font-bold text-gray-900">{result.primaryCondition}</h3>
                    </div>
                    {renderUrgencyBadge(result.urgencyLevel)}
                  </div>
                </div>

                {/* Care Steps Card */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <CheckCircle size={20} className="text-[#1D9E75]" />
                    <h4 className="text-lg font-bold text-gray-900">Recommended Care Steps</h4>
                  </div>
                  
                  {result.careSteps && result.careSteps.length > 0 ? (
                    <ul className="space-y-4">
                      {result.careSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <div className="mt-1 w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0 text-xs font-bold border border-slate-200">
                            {idx + 1}
                          </div>
                          <p className="text-gray-700 font-medium leading-relaxed">{step}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500 italic">No specific steps provided. Please consult a physician.</p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="mt-8 pt-4 flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={handleReset}
                    className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-center"
                  >
                    Check Another Symptom
                  </button>
                  <button 
                    onClick={onClose}
                    className="flex-1 py-3 px-4 bg-[#0A4D3C] hover:bg-[#0D1F1A] text-white font-bold rounded-xl transition-colors shadow-md text-center"
                  >
                    Close Analysis
                  </button>
                </div>
              </motion.div>
            )}
            
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
