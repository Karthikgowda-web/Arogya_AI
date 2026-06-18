import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, X, Calendar, Stethoscope, Pill, ChevronRight, Activity } from 'lucide-react';
import { API_BASE_URL } from '../config';
import { useAppContext } from '../context/AppContext';

const HistoryModal = ({ isOpen, onClose, isInline }) => {
  const [history, setHistory] = useState({ encounters: [], prescriptions: [] });
  const [loading, setLoading] = useState(true);
  const { activeProfileContext } = useAppContext();

  useEffect(() => {
    if (isOpen || isInline) {
      fetchHistory();
    }
  }, [isOpen, isInline, activeProfileContext]);

  const fetchHistory = async () => {
    try {
      const storedUserStr = localStorage.getItem('aarogya_user');
      const user = storedUserStr ? JSON.parse(storedUserStr) : null;
      const userId = user ? (user._id || user.id) : null;

      let url = `${API_BASE_URL}/history`;
      if (activeProfileContext && userId && activeProfileContext._id !== userId) {
        url += `?dependentId=${activeProfileContext._id}`;
      }

      const token = localStorage.getItem('aarogya_token');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, { headers });
      const data = await response.json();
      
      // Safety checks for API response fields
      setHistory({
        encounters: data.encounters || [],
        prescriptions: data.prescriptions || []
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const renderMain = () => (
    <>
      {/* Prescriptions Section */}
      <div className="space-y-4">
        <h4 className="text-brand-blue font-bold flex items-center gap-2 px-2">
          <Pill size={18} className="text-brand-sage" />
          Recent Prescriptions
        </h4>
        {history.prescriptions.length > 0 ? (
          history.prescriptions.map((item, idx) => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              key={item._id}
              className="bg-white p-5 rounded-3xl border border-brand-blue/5 shadow-sm hover:shadow-md transition-all group"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-xs font-bold text-brand-sage uppercase tracking-widest">{formatDate(item.createdAt)}</p>
                  <p className="text-brand-blue font-black text-lg mt-1 font-display">Dr. {item.doctorName}</p>
                </div>
                <div className="p-2 bg-brand-sage/10 rounded-xl text-brand-sage">
                  <ChevronRight size={20} />
                </div>
              </div>
              <div className="p-3 bg-brand-cream/50 rounded-2xl border border-brand-blue/5">
                <div className="flex items-center gap-2 text-brand-blue/40 text-[10px] font-bold uppercase mb-1">
                  <Activity size={12} /> Diagnosis
                </div>
                <p className="text-brand-blue/80 text-sm font-medium">{item.diagnosis}</p>
              </div>
            </motion.div>
          ))
        ) : (
          <p className="text-center py-10 text-brand-blue/30 italic">No prescriptions found</p>
        )}
      </div>

      {/* AI Encounters Section */}
      <div className="space-y-4">
        <h4 className="text-brand-blue font-bold flex items-center gap-2 px-2">
          <Stethoscope size={18} className="text-brand-blue" />
          Symptom Checks
        </h4>
        {history.encounters.length > 0 ? (
          history.encounters.map((item, idx) => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              key={item._id}
              className="bg-white p-5 rounded-3xl border border-brand-blue/5 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex justify-between items-center mb-3">
                <p className="text-xs font-bold text-brand-blue/30 uppercase tracking-widest">{formatDate(item.createdAt)}</p>
                <span className="px-3 py-1 bg-brand-blue/5 text-brand-blue text-[10px] font-bold rounded-full">AI Analysis</span>
              </div>
              <p className="text-brand-blue font-bold text-sm leading-relaxed">
                {item.detectedSymptoms}
              </p>
            </motion.div>
          ))
        ) : (
          <p className="text-center py-10 text-brand-blue/30 italic">No symptom history found</p>
        )}
      </div>
    </>
  );

  if (isInline) {
    return (
      <div className="w-full flex flex-col flex-1 overflow-y-auto">
        <div className="px-6 py-4 flex items-center gap-3 bg-brand-sage text-white shrink-0">
          <div className="bg-white/20 p-2 rounded-xl">
            <FileText size={20} />
          </div>
          <h3 className="text-lg font-bold tracking-tight">Medical History</h3>
        </div>
        <div className="p-4 flex-1 overflow-y-auto space-y-6">
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <Activity className="text-brand-sage animate-pulse" size={48} />
            </div>
          ) : renderMain()}
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-full max-w-2xl bg-brand-cream rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/20 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="px-8 py-6 flex justify-between items-center bg-brand-sage text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl">
                  <FileText size={24} />
                </div>
                <h3 className="text-xl font-bold tracking-tight">Medical History</h3>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-8 flex-1 overflow-y-auto custom-scrollbar space-y-8">
              {loading ? (
                <div className="h-64 flex items-center justify-center">
                  <Activity className="text-brand-sage animate-pulse" size={48} />
                </div>
              ) : renderMain()}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default HistoryModal;
