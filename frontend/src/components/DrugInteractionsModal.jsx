import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Search,
  Plus,
  X,
  Info
} from 'lucide-react';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import { useApiQuery } from '../hooks/useApiQuery';
import {
  GreenHeader,
  Card,
  PrimaryButton,
  Chip,
  SectionTitle,
  BottomSheet,
  Skeleton,
  EmptyState,
  ErrorState
} from './shared';
import { PillShieldSvg } from './ui/Illustrations';

const COMPLIANCE_DISCLAIMER =
  'This is general advice. Always consult a doctor or pharmacist before changing any medicine.';

export default function DrugInteractionsModal({ isOpen, onClose, medications = [] }) {
  const { activeProfileContext } = useAppContext();

  const storedUserStr = localStorage.getItem('aarogya_user');
  const storedUser = storedUserStr ? JSON.parse(storedUserStr) : null;
  const userId = storedUser ? (storedUser._id || storedUser.id) : null;
  const isDependent = activeProfileContext && userId && activeProfileContext._id !== userId;
  const depQuery = isDependent ? `?dependentId=${activeProfileContext._id}` : '';
  const hasToken = Boolean(localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken'));

  const { data: remindersData } = useApiQuery(`/reminders/today${depQuery}`, {
    enabled: isOpen && hasToken,
    initialData: []
  });
  const { data: activeRxData } = useApiQuery(`/prescriptions/active${depQuery}`, {
    enabled: isOpen && hasToken,
    initialData: []
  });

  const userMedsList = useMemo(() => {
    const names = [
      ...medications.map(m => (typeof m === 'string' ? m : m?.name)),
      ...(Array.isArray(remindersData) ? remindersData.map(r => r.name) : []),
      ...(Array.isArray(activeRxData) ? activeRxData.map(m => m.name) : [])
    ].filter(Boolean);
    return [...new Set(names)];
  }, [medications, remindersData, activeRxData]);

  // View steps: 'landing' | 'picker' | 'results'
  const [step, setStep] = useState('landing');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [learnMoreItem, setLearnMoreItem] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setStep('landing');
      setSelectedMeds(userMedsList.slice(0, 4));
      setResult(null);
      setError(null);
      setSearchQuery('');
    }
  }, [isOpen, userMedsList]);

  if (!isOpen) return null;

  const filteredUserMeds = userMedsList.filter(name =>
    name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const toggleSelectMed = (name) => {
    setSelectedMeds(prev =>
      prev.includes(name) ? prev.filter(m => m !== name) : [...prev, name]
    );
  };

  const handleAddCustomMed = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (!selectedMeds.some(m => m.toLowerCase() === trimmed.toLowerCase())) {
      setSelectedMeds(prev => [...prev, trimmed]);
    }
    setSearchQuery('');
  };

  const runCheck = async () => {
    if (selectedMeds.length < 2) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await api.post('/interactions/check', {
        medications: selectedMeds
      });
      setResult(response.data?.data || { summary: 'Interaction check complete.', findings: [] });
      setStep('results');
    } catch (err) {
      console.error('[DrugInteractions] Check failed:', err);
      setError(err.response?.data?.error || 'Unable to check interactions. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityStyle = (severity) => {
    const s = String(severity || '').toLowerCase();
    if (s === 'severe' || s === 'major') {
      return {
        label: 'Major',
        bg: 'var(--color-red-bg)',
        fg: 'var(--color-red)'
      };
    }
    if (s === 'mild' || s === 'moderate') {
      return {
        label: 'Moderate',
        bg: 'var(--color-orange-bg)',
        fg: 'var(--color-orange)'
      };
    }
    return {
      label: 'Minor',
      bg: 'var(--color-mint-start)',
      fg: 'var(--color-green-accent)'
    };
  };

  return (
    <div
      style={{ background: 'var(--gradient-mint)' }}
      className="fixed top-0 left-0 right-0 bottom-[calc(66px+env(safe-area-inset-bottom,0px))] z-40 mx-auto max-w-[430px] flex flex-col overflow-hidden"
    >
      {/* Faint leaf decoration */}
      <svg
        viewBox="0 0 140 140"
        className="absolute top-32 left-0 w-28 h-28 opacity-[0.07] pointer-events-none"
        aria-hidden="true"
      >
        <path d="M10 10C65 18 110 60 118 115C63 107 18 65 10 10Z" fill="var(--color-green-accent)" />
      </svg>

      {/* Header */}
      <GreenHeader
        title="Drug Interactions"
        onBack={() => {
          if (step === 'picker' || step === 'results') {
            setStep('landing');
          } else {
            onClose?.();
          }
        }}
      />

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 pt-1 pb-24 space-y-5 relative z-10">
        {/* STEP A: Reference Landing View */}
        {step === 'landing' && (
          <>
            <div className="text-center space-y-3 pt-1">
              <PillShieldSvg className="w-28 h-24 mx-auto" />
              <p className="text-xs font-medium text-[var(--color-text-secondary)] max-w-[260px] mx-auto leading-relaxed">
                Check for potential interactions between medicines
              </p>
            </div>

            <PrimaryButton onClick={() => setStep('picker')}>
              Check Interactions
            </PrimaryButton>

            {/* Common Warnings section — NO hardcoded fake warnings */}
            <section className="space-y-2.5 pt-1">
              <SectionTitle title="Common Warnings" />
              <EmptyState
                icon={AlertTriangle}
                title="No backend warnings feed connected"
                description="Common warnings from the clinical database are not yet available via API. Tap Check Interactions above to screen your medicines."
              />
            </section>
          </>
        )}

        {/* STEP B (Addition): Medicine Picker */}
        {step === 'picker' && (
          <div className="space-y-4 pt-1">
            <form onSubmit={handleAddCustomMed} className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search or add medicine..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-[var(--border)] bg-[var(--color-surface)] text-xs text-[var(--color-text-primary)]"
                />
              </div>
              <button
                type="submit"
                aria-label="Add custom medicine"
                style={{ backgroundColor: 'var(--color-mint-start)', color: 'var(--color-green-dark)' }}
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus size={18} />
              </button>
            </form>

            {/* Selected Medicines Chips */}
            <Card className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                  Selected ({selectedMeds.length})
                </span>
                {selectedMeds.length < 2 && (
                  <span className="text-[11px] font-medium text-[var(--color-orange)]">
                    Select at least 2 medicines
                  </span>
                )}
              </div>

              {selectedMeds.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedMeds.map((med) => (
                    <Chip key={med} active onClick={() => toggleSelectMed(med)}>
                      <span>{med}</span>
                      <X size={12} />
                    </Chip>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Tap medicines below or add by name above.
                </p>
              )}
            </Card>

            {/* User's Medicines from Reminders / Prescriptions */}
            {filteredUserMeds.length > 0 && (
              <Card className="p-4 space-y-2">
                <div className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Your Medicines
                </div>
                <div className="flex flex-wrap gap-2">
                  {filteredUserMeds.map((med) => {
                    const isSelected = selectedMeds.includes(med);
                    return (
                      <Chip key={med} active={isSelected} onClick={() => toggleSelectMed(med)}>
                        {med}
                      </Chip>
                    );
                  })}
                </div>
              </Card>
            )}

            {loading && <Skeleton lines={3} />}
            {error && <ErrorState message={error} onRetry={runCheck} />}

            <PrimaryButton
              onClick={runCheck}
              disabled={loading || selectedMeds.length < 2}
            >
              {loading ? 'Checking...' : 'Check'}
            </PrimaryButton>
          </div>
        )}

        {/* STEP C (Addition): Result View */}
        {step === 'results' && result && (
          <div className="space-y-4 pt-1">
            <Card className="p-4 space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-green-accent)]">
                Interaction Summary
              </div>
              <p className="text-xs font-medium text-[var(--color-text-primary)] leading-relaxed">
                {result.summary}
              </p>
            </Card>

            {Array.isArray(result.findings) && result.findings.length > 0 ? (
              <div className="space-y-3">
                {result.findings.map((finding, idx) => {
                  const sev = getSeverityStyle(finding.severity);
                  return (
                    <Card key={idx} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{ backgroundColor: sev.bg, color: sev.fg }}
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                        >
                          {sev.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setLearnMoreItem(finding)}
                          style={{ color: 'var(--color-green-accent)' }}
                          className="text-xs font-semibold cursor-pointer"
                        >
                          Learn More →
                        </button>
                      </div>
                      <p className="text-xs text-[var(--color-text-primary)] leading-relaxed">
                        {finding.description}
                      </p>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="p-5 text-center space-y-2">
                <ShieldAlert size={24} style={{ color: 'var(--color-green-accent)' }} className="mx-auto" />
                <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
                  No known interactions found
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  No major pairs were flagged in this check. Note that automated screening does not guarantee safety.
                </p>
              </Card>
            )}

            {/* Mandatory Disclaimer */}
            <div
              style={{ backgroundColor: 'var(--color-mint-start)' }}
              className="p-3 rounded-2xl text-[11px] text-[var(--color-text-secondary)] text-center"
            >
              {COMPLIANCE_DISCLAIMER}
            </div>

            <PrimaryButton onClick={() => setStep('picker')}>
              Check Different Medicines
            </PrimaryButton>
          </div>
        )}
      </div>

      {/* Learn More Detail Sheet */}
      <BottomSheet
        isOpen={!!learnMoreItem}
        onClose={() => setLearnMoreItem(null)}
        title="Interaction Details"
        subtitle="Informational guidance from screening response"
      >
        {learnMoreItem && (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-[var(--color-text-primary)] leading-relaxed">
              <Info size={16} style={{ color: 'var(--color-blue)' }} className="shrink-0 mt-0.5" />
              <p>{learnMoreItem.description}</p>
            </div>
            <div
              style={{ backgroundColor: 'var(--color-mint-start)' }}
              className="p-3 rounded-2xl text-[11px] text-[var(--color-text-secondary)]"
            >
              {COMPLIANCE_DISCLAIMER}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
