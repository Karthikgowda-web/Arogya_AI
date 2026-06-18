import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pill, X, Clock, Sun, Moon, Coffee, AlertCircle, CheckCircle2, Circle } from 'lucide-react';
import { API_BASE_URL } from '../config';
import { useAppContext } from '../context/AppContext';

const ScheduleModal = ({ isOpen, onClose }) => {
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [takenDoses, setTakenDoses] = useState({}); // { 'medId-dose': true }
  const { activeProfileContext } = useAppContext();

  useEffect(() => {
    if (isOpen) {
      fetchSchedule();
      // Load taken doses from localStorage for persistence
      const saved = localStorage.getItem('takenDoses');
      if (saved) setTakenDoses(JSON.parse(saved));
    }
  }, [isOpen, activeProfileContext]);

  const fetchSchedule = async () => {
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
      
      const prescriptions = data.prescriptions || [];
      const allMeds = prescriptions.flatMap(p => {
        const rawMeds = p.medications && p.medications.length > 0 
          ? p.medications 
          : p.medicines || [];
        return rawMeds.map(m => ({ 
          ...m, 
          id: m.name + p._id, 
          doctor: p.doctorName || p.doctorDetails || 'Unknown Doctor', 
          date: p.createdAt 
        }));
      });
      
      setSchedule(allMeds);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleDose = (medId, doseType) => {
    const key = `${medId}-${doseType}`;
    const newTaken = { ...takenDoses, [key]: !takenDoses[key] };
    setTakenDoses(newTaken);
    localStorage.setItem('takenDoses', JSON.stringify(newTaken));
  };

  const calculateProgress = () => {
    if (schedule.length === 0) return 0;
    let totalDoses = 0;
    let completedDoses = 0;

    schedule.forEach(med => {
      const parts = med.frequency.split('-');
      parts.forEach((count, idx) => {
        if (count !== '0') {
          totalDoses++;
          if (takenDoses[`${med.id}-${idx}`]) completedDoses++;
        }
      });
    });

    return totalDoses > 0 ? Math.round((completedDoses / totalDoses) * 100) : 0;
  };

  const getDoseSection = (med, doseType, icon, label, colorClass, idx) => {
    const parts = med.frequency.split('-');
    if (parts[idx] === '0') return null;

    const isTaken = takenDoses[`${med.id}-${idx}`];

    return (
      <button 
        onClick={() => toggleDose(med.id, idx)}
        className={`flex items-center justify-between p-3 rounded-2xl transition-all border ${
          isTaken ? 'bg-brand-sage/10 border-brand-sage/20' : 'bg-gray-50 border-transparent hover:border-brand-blue/10'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className={isTaken ? 'text-brand-sage' : colorClass}>
            {icon}
          </div>
          <div className="text-left">
            <p className={`text-[10px] font-bold uppercase ${isTaken ? 'text-brand-sage/60' : 'text-gray-400'}`}>{label}</p>
            <p className={`text-xs font-bold ${isTaken ? 'text-brand-sage' : 'text-brand-blue'}`}>
              {parts[idx]} {parts[idx] === '1' ? 'Pill' : 'Pills'}
            </p>
          </div>
        </div>
        {isTaken ? <CheckCircle2 className="text-brand-sage" size={20} /> : <Circle className="text-gray-300" size={20} />}
      </button>
    );
  };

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
                  <Clock size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold tracking-tight">Daily Dose</h3>
                  <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1">Medication Tracker</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-8 flex-1 overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="h-64 flex items-center justify-center">
                  <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Progress Card */}
                  <div className="p-6 rounded-[2rem] bg-white border border-brand-blue/10 shadow-sm flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="text-lg font-black text-brand-blue">Daily Progress</h4>
                      <p className="text-sm text-brand-blue/60">You've taken {calculateProgress()}% of your doses today.</p>
                    </div>
                    <div className="relative h-16 w-16">
                      <svg className="h-full w-full" viewBox="0 0 36 36">
                        <path className="text-gray-100" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                        <path className="text-brand-sage transition-all duration-1000" strokeWidth="3" strokeDasharray={`${calculateProgress()}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                        <text x="18" y="20.5" className="text-[8px] font-black text-brand-blue" textAnchor="middle">{calculateProgress()}%</text>
                      </svg>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {schedule.length > 0 ? (
                      schedule.map((med, idx) => (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          key={idx}
                          className="bg-white rounded-[2.5rem] border border-brand-blue/5 shadow-sm overflow-hidden"
                        >
                          <div className="p-6 bg-brand-blue/[0.02] border-b border-brand-blue/5 flex items-center gap-4">
                            <div className="p-4 bg-[#3B52A1] text-white rounded-2xl shadow-lg shadow-[#3B52A1]/20">
                              <Pill size={24} />
                            </div>
                            <div>
                              <p className="text-brand-blue font-black text-lg leading-tight">{med.name}</p>
                              <p className="text-brand-blue/40 text-[10px] font-bold uppercase tracking-wider">{med.dosage} • Dr. {med.doctor}</p>
                            </div>
                          </div>

                          <div className="p-6 space-y-3">
                            {getDoseSection(med, 0, <Sun size={18} />, 'Morning', 'text-orange-500', 0)}
                            {getDoseSection(med, 1, <Coffee size={18} />, 'Afternoon', 'text-amber-600', 1)}
                            {getDoseSection(med, 2, <Moon size={18} />, 'Night', 'text-indigo-600', 2)}
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="text-center py-20">
                        <Pill size={48} className="text-brand-blue/10 mx-auto mb-4" />
                        <p className="text-brand-blue/40 font-medium">No medications found in your history.</p>
                        <p className="text-xs text-brand-blue/20 mt-1">Scan a prescription to start tracking.</p>
                      </div>
                    )}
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

export default ScheduleModal;
