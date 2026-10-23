import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, AlertCircle, CheckCircle2, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../api';

function formatTimestamp(ts) {
  const date = new Date(ts);
  return date.toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export default function ActivityHistoryView() {

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Track which history log card is currently expanded to show complete data
  const [activeLogId, setActiveLogId] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) return; // Prevent premature fetch execution

    const fetchHistory = async () => {
      try {
        const response = await api.get('/activity/log');
        if (response.data.success) {
          setRecords(response.data.data);
        } else {
          setError('Failed to load activity history.');
        }
      } catch (err) {
        console.error('ActivityHistory fetch error:', err);
        setError('Could not load your history. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="p-4 space-y-6 pb-8 bg-white min-h-screen"
    >
      {/* Header */}
      <div className="mt-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Activity History Log</h1>
          <p className="text-sm text-[#4B5563] mt-1">
            {loading ? 'Loading...' : `${records.length} events recorded`}
          </p>
        </div>
        {!loading && records.length > 0 && (
          <button
            onClick={async () => {
              try {
                const token = localStorage.getItem('token') || localStorage.getItem('userToken');
                if (!token) return; // Prevent premature fetch execution
                const response = await api.get('/activity/log');
                if (response.data.success) setRecords(response.data.data);
              } catch (err) {
                console.error('Purge failed:', err);
              }
            }}
            className="text-xs text-slate-400 hover:text-red-500 transition-colors mt-1 font-medium whitespace-nowrap"
            title="Remove old records with no medication data"
          >
            Clear Stale Logs
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-sm flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-[var(--primary)] gap-3">
          <Loader2 size={36} className="animate-spin" />
          <p className="text-sm font-semibold">Loading history...</p>
        </div>
      ) : records.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 px-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-slate-400 shadow-sm">
            <FileText size={32} strokeWidth={1.5} />
          </div>
          <p className="text-slate-500 text-sm font-medium leading-relaxed max-w-[240px]">
            No activity yet. Check off a medication or scan a prescription to start your log.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((log) => {
            const isMed = log.logType === 'medication_taken';
            const isScan = log.logType === 'prescription_scanned';
            const isExpanded = activeLogId === log._id;

            return (
              <div
                key={log._id}
                className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden cursor-pointer select-none transition-shadow hover:shadow-md"
                onClick={() => setActiveLogId(activeLogId === log._id ? null : log._id)}
              >
                {/* Main Row — always visible */}
                <div className="flex items-start gap-4 p-4">
                  {/* Icon */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5
                    ${isMed ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}
                  >
                    {isMed ? <CheckCircle2 size={20} /> : <FileText size={20} />}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#0F172A] text-sm">{log.title}</p>
                    {log.metaDetails && (
                      <p className="text-xs text-[#4B5563] mt-0.5">{log.metaDetails}</p>
                    )}
                    <p className="text-xs text-[#4B5563] mt-2 font-medium">
                      {isMed ? '✅ Taken on' : '📄 Scanned on'}{' '}
                      <span className="font-semibold text-[#0F172A]">
                        {formatTimestamp(log.exactTimestamp)}
                      </span>
                    </p>
                  </div>

                  {/* Expand chevron — shown on all scan records */}
                  {isScan && (
                    <div className={`shrink-0 mt-1 transition-colors ${isExpanded ? 'text-[var(--primary)]' : 'text-slate-400'}`}>
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  )}
                </div>

                {/* Expandable Medication Breakdown */}
                <AnimatePresence initial={false}>
                  {isExpanded && isScan && (
                    <motion.div
                      key="expand"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="mt-0 mx-4 mb-4 bg-slate-50/50 border-t border-slate-100 rounded-xl p-3">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                          📋 Extracted Medication History Details:
                        </p>
                        <div className="space-y-2">
                          {log.extractedItems && log.extractedItems.length > 0 ? (
                            log.extractedItems.map((med, index) => (
                              <div
                                key={index}
                                className="flex justify-between items-center text-sm border-b border-slate-100 pb-1.5 last:border-0 last:pb-0"
                              >
                                <span className="font-medium text-slate-800">{med.name}</span>
                                <span className="text-xs text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0 ml-2">
                                  {med.frequency}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-400 italic">
                              No medication metadata found in this record. Scan a new prescription to generate a full breakdown.
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
