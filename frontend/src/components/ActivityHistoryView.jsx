import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, FileText, ChevronDown, ChevronUp, History } from 'lucide-react';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import { Card, SkeletonCard, ErrorState, EmptyState } from './ui/DesignSystem';

function formatTimestamp(ts, use24Hour) {
  const date = new Date(ts);
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: !use24Hour
  });
}

export default function ActivityHistoryView({ onOpenScanSheet }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'prescription_scanned' | 'medication_taken'
  const [activeLogId, setActiveLogId] = useState(null);

  const { use24Hour, refreshTick } = useAppContext();

  const fetchHistory = useCallback(async () => {
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/activity/log');
      if (response.data?.success) {
        setRecords(Array.isArray(response.data.data) ? response.data.data : []);
      } else {
        setError('Failed to load activity history.');
      }
    } catch (err) {
      console.error('ActivityHistory fetch error:', err);
      setError('Could not load your history. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory, refreshTick]);

  const filtered = records.filter(r => (filter === 'all' ? true : r.logType === filter));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="p-4 space-y-5 pb-6"
    >
      <div className="pt-2">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Records & History</h1>
        <p className="text-xs text-[var(--muted)] mt-0.5">
          {loading ? 'Loading records...' : `${filtered.length} recorded events`}
        </p>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'All Activity' },
          { id: 'prescription_scanned', label: 'Scans' },
          { id: 'medication_taken', label: 'Doses Taken' }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-[#0d3b33] text-[#7fe0b8]'
                : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchHistory} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<History size={24} />}
          title="No records yet"
          description="Scanned prescriptions, lab reports, and logged doses will appear here."
          actionLabel="Scan Prescription"
          onAction={onOpenScanSheet}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((record) => {
            const isScan = record.logType === 'prescription_scanned';
            const hasItems = isScan && Array.isArray(record.extractedItems) && record.extractedItems.length > 0;
            const isExpanded = activeLogId === record._id;

            return (
              <Card key={record._id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => hasItems && setActiveLogId(isExpanded ? null : record._id)}
                  className={`w-full text-left p-4 flex items-start gap-3 ${hasItems ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                      isScan
                        ? 'bg-[var(--sky)]/12 text-[var(--sky)]'
                        : 'bg-[var(--c-primary-pale)] text-[var(--deep-green-mid)] dark:text-[var(--mint)]'
                    }`}
                  >
                    {isScan ? <FileText size={18} /> : <CheckCircle2 size={18} />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[var(--ink)] truncate">
                        {record.title}
                      </h3>
                      {hasItems && (
                        <span className="text-[var(--muted)] shrink-0">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </span>
                      )}
                    </div>
                    {record.metaDetails && (
                      <p className="text-xs text-[var(--muted)] mt-0.5">{record.metaDetails}</p>
                    )}
                    <p className="text-[11px] text-[var(--c-text-faint)] mt-1.5 font-medium">
                      {formatTimestamp(record.exactTimestamp, use24Hour)}
                    </p>
                  </div>
                </button>

                <AnimatePresence>
                  {isExpanded && hasItems && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 space-y-2"
                    >
                      {record.extractedItems.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs bg-[var(--surface)] p-2.5 rounded-xl border border-[var(--border)]">
                          <span className="font-bold text-[var(--ink)]">{item.name}</span>
                          <span className="text-[var(--muted)]">{item.dosage} · {item.frequency}</span>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
