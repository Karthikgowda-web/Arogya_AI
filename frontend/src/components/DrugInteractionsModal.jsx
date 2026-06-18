import React, { useState } from 'react';
import axios from 'axios';
import { ShieldAlert, X, Activity, AlertTriangle, CheckCircle, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE_URL } from '../config';

export default function DrugInteractionsModal({ isOpen, onClose, medications = [] }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const runScreening = async () => {
    if (!medications || medications.length === 0) {
      setError("No active medications found in your profile to screen.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Map to strings if they are objects
      const activeMedsListArray = medications.map(m => typeof m === 'string' ? m : m.name);
      
      const response = await axios.post(`${API_BASE_URL}/interactions/check`, {
        medications: activeMedsListArray
      });

      setResult(response.data.data);
    } catch (err) {
      console.error(err);
      setError("Connection issue. Unable to reach the clinical knowledge base. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetModal = () => {
    setResult(null);
    setError(null);
    onClose();
  };

  const renderFindingCard = (finding, idx) => {
    const severity = finding.severity?.toLowerCase();
    
    if (severity === 'severe') {
      return (
        <div key={idx} className="p-4 mb-3 rounded-xl bg-[#FCEBEB] border border-red-100 flex items-start gap-3">
          <ShieldAlert className="text-[#A32D2D] shrink-0 mt-0.5" size={20} />
          <p className="text-[#A32D2D] text-sm font-medium leading-relaxed">{finding.description}</p>
        </div>
      );
    } else if (severity === 'mild') {
      return (
        <div key={idx} className="p-4 mb-3 rounded-xl bg-[#FAEEDA] border border-amber-100 flex items-start gap-3">
          <AlertTriangle className="text-[#854F0B] shrink-0 mt-0.5" size={20} />
          <p className="text-[#854F0B] text-sm font-medium leading-relaxed">{finding.description}</p>
        </div>
      );
    } else {
      return (
        <div key={idx} className="p-4 mb-3 rounded-xl bg-[#E1F5EE] border border-teal-100 flex items-start gap-3">
          <CheckCircle className="text-[#0F6E56] shrink-0 mt-0.5" size={20} />
          <p className="text-[#0F6E56] text-sm font-medium leading-relaxed">{finding.description}</p>
        </div>
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-center items-center p-4 sm:p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-[#FFFFFF] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] relative border border-gray-200"
      >
        {/* Close Button */}
        <button 
          onClick={resetModal} 
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-colors z-10"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 p-6 sm:px-8 border-b border-gray-100 bg-white">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <ShieldAlert size={28} />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] font-fraunces">Drug Interaction Screening</h2>
          </div>
        </div>

        <div className="p-6 sm:p-8 flex-1 overflow-y-auto bg-white">
          <AnimatePresence mode="wait">
            
            {/* State 1: Description & Summary */}
            {!loading && !result && (
              <motion.div 
                key="input"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col h-full space-y-6"
              >
                <p className="text-sm text-slate-600 font-medium leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                  This utility cross-checks your currently active medications to detect unsafe biomedical cross-reactions, overlapping side effects, or clinical contraindications.
                </p>

                <div>
                  <h3 className="font-bold text-gray-900 mb-3 text-sm uppercase tracking-wider">Active Patient Medications</h3>
                  {medications && medications.length > 0 ? (
                    <ul className="space-y-2">
                      {medications.map((med, idx) => {
                        const medName = typeof med === 'string' ? med : med.name;
                        return (
                          <li key={idx} className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
                            <Activity size={16} className="text-[#1D9E75]" />
                            <span className="text-[#0F172A] font-bold text-sm">{medName}</span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="p-4 bg-slate-50 rounded-lg text-slate-500 text-sm italic border border-slate-100 text-center">
                      No active medications found in schedule.
                    </div>
                  )}
                </div>
                
                {error && (
                  <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl flex gap-3 text-rose-700">
                    <AlertTriangle size={20} className="shrink-0" />
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                )}

                <div className="pt-4 mt-auto">
                  <button 
                    onClick={runScreening}
                    disabled={!medications || medications.length === 0}
                    className="w-full py-4 bg-[#1D9E75] hover:bg-[#16805D] text-white font-bold rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 text-base"
                  >
                    <Shield size={20} />
                    Run Safety Screening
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
                className="flex flex-col items-center justify-center py-24 text-center"
              >
                <div className="relative mb-6">
                  <div className="w-20 h-20 border-4 border-slate-100 rounded-full"></div>
                  <div className="w-20 h-20 border-4 border-[#1D9E75] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
                  <ShieldAlert className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[#1D9E75]" size={28} />
                </div>
                <h3 className="text-xl font-bold text-[#0F172A] mb-2">Analyzing clinical databases...</h3>
                <p className="text-slate-500 font-medium max-w-sm animate-pulse">Cross-referencing biomedical interactions.</p>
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
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Clinical Report Summary</h3>
                  <p className="text-lg font-bold text-[#0F172A] leading-relaxed">{result.summary}</p>
                </div>

                {result.status?.toLowerCase() === 'safe' && (!result.findings || result.findings.length === 0) ? (
                  <div className="p-5 rounded-xl bg-[#E1F5EE] border border-teal-100 flex items-start gap-3 shadow-sm">
                    <CheckCircle className="text-[#0F6E56] shrink-0 mt-0.5" size={24} />
                    <p className="text-[#0F6E56] text-base font-bold leading-relaxed">No major drug interactions detected. Safe to take as directed.</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {result.findings?.map((finding, idx) => renderFindingCard(finding, idx))}
                  </div>
                )}

                <div className="mt-8 pt-4">
                  <button 
                    onClick={resetModal}
                    className="w-full py-4 bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold rounded-xl transition-colors shadow-md text-center"
                  >
                    Acknowledge & Close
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
