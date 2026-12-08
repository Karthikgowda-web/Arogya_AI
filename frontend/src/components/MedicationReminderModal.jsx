import React, { useState } from 'react';
import api from '../api';
import { Bell, X, Smartphone, MessageSquare, Clock, CheckCircle2, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../context/AppContext';

export default function MedicationReminderModal({ isOpen, onClose, activeMedication }) {
  const { activeProfileContext } = useAppContext();
  const [isPushEnabled, setIsPushEnabled] = useState(true);
  const [isSmsEnabled, setIsSmsEnabled] = useState(false);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen || !activeMedication) return null;

  const handleActivate = async () => {
    if (isSmsEnabled && (!phone || phone.trim().length < 10)) {
      setError("Please enter a valid phone number for SMS alerts.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const storedUserStr = localStorage.getItem('aarogya_user');
      const storedUser = storedUserStr ? JSON.parse(storedUserStr) : null;
      const userId = storedUser ? (storedUser._id || storedUser.id) : null;
      const isDependent = activeProfileContext && userId && activeProfileContext._id !== userId;

      const response = await api.post('/reminders/activate', {
        medicationName: activeMedication.name,
        time: activeMedication.scheduledTime || activeMedication.time,
        channels: { push: isPushEnabled, sms: isSmsEnabled },
        phone: phone.trim(),
        ...(isDependent ? { dependentId: activeProfileContext._id } : {})
      });

      setResult(response.data.data);
    } catch (err) {
      console.error(err);
      setError("Failed to initialize the reminder system. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetModal = () => {
    setResult(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4 sm:p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-[#FFFFFF] w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col relative border border-gray-200"
      >
        {/* Close Button */}
        <button 
          onClick={resetModal} 
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-colors z-10"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 p-6 border-b border-gray-100">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Bell size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">Configure Smart Reminders</h2>
          </div>
        </div>

        <div className="p-6 flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            
            {/* State 1: Configuration Form */}
            {!loading && !result && (
              <motion.div 
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col space-y-6"
              >
                {/* Parsed Schedule Summary */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                  <h3 className="text-lg font-bold text-[#0F172A] mb-2">{activeMedication.name}</h3>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg border border-blue-100 text-xs font-semibold">
                    <Clock size={14} />
                    Detected Frequency: {activeMedication.dosage} ({activeMedication.time})
                  </div>
                </div>

                {/* Alert Channels */}
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Alert Channels</h4>
                  
                  {/* Push Notifications Toggle */}
                  <div className="flex items-start justify-between gap-4 p-4 border border-gray-200 rounded-xl bg-white shadow-sm">
                    <div className="flex items-start gap-3">
                      <Smartphone className="text-gray-500 mt-0.5" size={20} />
                      <div>
                        <p className="font-bold text-[#0F172A] text-sm">Push Notifications</p>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">Receive instant browser alerts directly on this device.</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                      <input type="checkbox" className="sr-only peer" checked={isPushEnabled} onChange={() => setIsPushEnabled(!isPushEnabled)} />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1D9E75]"></div>
                    </label>
                  </div>

                  {/* SMS Text Reminders Toggle */}
                  <div className="flex items-start justify-between gap-4 p-4 border border-gray-200 rounded-xl bg-white shadow-sm">
                    <div className="flex items-start gap-3">
                      <MessageSquare className="text-gray-500 mt-0.5" size={20} />
                      <div>
                        <p className="font-bold text-[#0F172A] text-sm">SMS Text Reminders</p>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">Send automated text alerts to your registered mobile number.</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                      <input type="checkbox" className="sr-only peer" checked={isSmsEnabled} onChange={() => setIsSmsEnabled(!isSmsEnabled)} />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1D9E75]"></div>
                    </label>
                  </div>
                </div>

                {/* Conditional Phone Input */}
                <AnimatePresence>
                  {isSmsEnabled && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-2">
                        <label className="block text-xs font-bold text-gray-700 mb-2">Mobile Number</label>
                        <input 
                          type="tel" 
                          placeholder="+1 (555) 000-0000" 
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full p-4 border border-gray-300 rounded-xl text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/20 focus:border-[#1D9E75] transition-all font-medium"
                          style={{ color: '#111827' }}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-3 text-rose-700">
                    <ShieldAlert size={18} className="shrink-0 mt-0.5" />
                    <p className="text-xs font-bold">{error}</p>
                  </div>
                )}

                <div className="pt-4">
                  <button 
                    onClick={handleActivate}
                    disabled={!isPushEnabled && !isSmsEnabled}
                    className="w-full py-4 bg-[#1D9E75] hover:bg-[#16805D] text-white font-bold rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 text-base"
                  >
                    Activate Daily Alerts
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
                className="flex flex-col items-center justify-center py-16 text-center"
              >
                <div className="relative mb-6">
                  <div className="w-16 h-16 border-4 border-slate-100 rounded-full"></div>
                  <div className="w-16 h-16 border-4 border-[#1D9E75] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
                  <Bell className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[#1D9E75]" size={20} />
                </div>
                <h3 className="text-lg font-bold text-[#0F172A] mb-2">Initializing alert engines...</h3>
                <p className="text-slate-500 text-sm font-medium animate-pulse">Syncing channels and setting up cron jobs.</p>
              </motion.div>
            )}

            {/* State 3: Success Confirmation */}
            {!loading && result && (
              <motion.div 
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-10 text-center"
              >
                <div className="w-20 h-20 bg-teal-50 text-[#1D9E75] rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 size={40} />
                </div>
                <h3 className="text-xl font-bold text-[#0F172A] mb-2">Reminders Active</h3>
                <p className="text-slate-600 text-sm font-medium mb-8 leading-relaxed max-w-[240px]">
                  Your medication schedule is securely linked. You'll be alerted when it's time for your dose.
                </p>
                <button 
                  onClick={resetModal}
                  className="w-full py-4 bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold rounded-xl transition-colors shadow-md text-center"
                >
                  Done
                </button>
              </motion.div>
            )}
            
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
