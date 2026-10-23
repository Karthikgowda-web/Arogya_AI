import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle, Package } from 'lucide-react';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import { useTranslation } from 'react-i18next';

export default function MedsView() {
  const { t } = useTranslation();
  const [meds, setMeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { activeProfileContext } = useAppContext();

  useEffect(() => {
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) return; // Prevent premature fetch execution

    const fetchActiveMeds = async () => {
      try {
        const storedUserStr = localStorage.getItem('aarogya_user');
        const user = storedUserStr ? JSON.parse(storedUserStr) : null;
        const userId = user ? (user._id || user.id) : null;

        let url = '/prescriptions/active';
        if (activeProfileContext && userId && activeProfileContext._id !== userId) {
          url += `?dependentId=${activeProfileContext._id}`;
        }

        const response = await api.get(url);
        if (response.data.success) {
          setMeds(response.data.data);
        } else {
          setError("Failed to load active medications.");
        }
      } catch (err) {
        console.error("Fetch Active Meds Error:", err);
        setError("Could not load your medicine cabinet. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchActiveMeds();
  }, [activeProfileContext]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="p-4 space-y-6 pb-8 bg-white min-h-screen"
    >
      {/* Header Section */}
      <div className="flex justify-between items-start mt-2">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">My Medicine Cabinet</h1>
          <p className="text-[var(--text-secondary)] text-sm font-medium mt-1">
            {loading ? "Loading..." : `${meds.length} Active Prescriptions`}
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-sm flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-[var(--primary)] gap-3 animate-pulse">
          <Loader2 size={36} className="animate-spin" />
          <p className="text-sm font-semibold">Loading cabinet...</p>
        </div>
      ) : meds.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 px-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-slate-400 shadow-sm">
            <Package size={32} strokeWidth={1.5} />
          </div>
          <p className="text-slate-500 text-sm font-medium leading-relaxed max-w-[240px]">
            Your cabinet is empty. Scan a prescription to add medications.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {meds.map((med) => (
            <div key={med.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              {/* Drug Header & Inventory Badge */}
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-[#0F172A] leading-tight flex-1 pr-3">
                  {med.name}
                </h3>
                
                {/* Inventory Badge */}
                <div className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 flex items-center gap-1.5 
                  ${med.inventoryCount <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}
                >
                  {med.inventoryCount <= 5 && <AlertCircle size={12} />}
                  {med.inventoryCount} {med.inventoryCount === 1 ? 'tablet' : 'tablets'} left
                </div>
              </div>

              {/* Course Progress Gauge */}
              <div className="mb-5">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700">Course Progress</span>
                  <span className="font-bold text-[#0F172A]">{med.daysRemaining} days remaining</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className="bg-[#1D9E75] h-2.5 rounded-full transition-all duration-500" 
                    style={{ width: `${med.progressPercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Intake Guidance Fields */}
              <div className="bg-slate-50 rounded-xl p-3.5 space-y-2">
                <div className="flex items-start gap-2">
                  <span className="text-[#4B5563] text-xs font-semibold uppercase tracking-wider shrink-0 mt-0.5">Frequency:</span>
                  <span className="text-sm font-medium text-[#0F172A]">{med.frequency}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[#4B5563] text-xs font-semibold uppercase tracking-wider shrink-0 mt-0.5">Instructions:</span>
                  <span className="text-sm font-medium text-[#0F172A]">{med.instruction}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
