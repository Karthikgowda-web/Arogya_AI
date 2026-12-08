import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
  Download,
  Sparkles
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import {
  GreenHeader,
  Card,
  PrimaryButton,
  CheckList,
  Skeleton,
  ErrorState
} from './shared';
import { BloodTubeSvg } from './ui/Illustrations';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const DISCLAIMER = 'This is general advice. Always consult a doctor for proper diagnosis.';

export default function BloodReportAnalyzer({ onBack }) {
  const { i18n } = useTranslation();
  const { showToast, triggerRefresh } = useAppContext();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [stage, setStage] = useState('idle'); // 'idle' | 'uploading' | 'analysing' | 'success' | 'error'
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedToHistory, setSavedToHistory] = useState(false);

  const validateAndSelectFile = (selected) => {
    if (!selected) return;
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError('Unsupported file type. Please choose a PDF, JPG, PNG, or WebP file.');
      setStage('error');
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setError('File is too large (max 10 MB). Please upload a smaller report.');
      setStage('error');
      return;
    }
    setFile(selected);
    setError(null);
    setStage('idle');
    setSavedToHistory(false);
  };

  const handleFileChange = (e) => {
    validateAndSelectFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const analyzeReport = async (targetFile = file) => {
    if (!targetFile) return;
    if (!consentChecked) {
      showToast('Please accept the consent notice before uploading.', 'error');
      return;
    }

    setStage('uploading');
    setError(null);
    setResult(null);
    setSavedToHistory(false);

    const formData = new FormData();
    formData.append('report', targetFile);

    try {
      setStage('analysing');
      const currentLang = i18n.language || 'en';
      const response = await api.post('/blood-report/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Accept-Language': currentLang
        }
      });

      const payload = response.data?.data;
      if (!payload) {
        setError('Unreadable report. Please try a clearer image or PDF.');
        setStage('error');
        return;
      }

      setResult(payload);
      setStage('success');
    } catch (err) {
      console.error('[BloodReportAnalyzer] API Error:', err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Network or analysis error. Please check your connection and retry.';
      setError(msg);
      setStage('error');
    }
  };

  const handleSaveToHistory = async () => {
    if (!result || isSaving || savedToHistory) return;
    setIsSaving(true);
    try {
      await api.post('/activity/log', {
        logType: 'prescription_scanned',
        title: 'Blood Report Analysis',
        metaDetails: result.summary || `Analyzed ${result.analysis?.length || 0} lab biomarkers`
      });
      setSavedToHistory(true);
      triggerRefresh();
      showToast('Blood report saved to History!', 'success');
    } catch (err) {
      console.error('[BloodReportAnalyzer] Save to history failed:', err);
      showToast('Could not save report to History.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setResult(null);
    setError(null);
    setStage('idle');
    setSavedToHistory(false);
  };

  const getStatusChip = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'normal') {
      return (
        <span
          style={{ backgroundColor: 'var(--color-mint-start)', color: 'var(--color-green-accent)' }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
        >
          <CheckCircle size={12} /> Normal
        </span>
      );
    }
    if (s === 'critical' || s === 'high') {
      return (
        <span
          style={{ backgroundColor: 'var(--color-red-bg)', color: 'var(--color-red)' }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
        >
          <ShieldAlert size={12} /> High / Critical
        </span>
      );
    }
    if (s === 'warning' || s === 'low') {
      return (
        <span
          style={{ backgroundColor: 'var(--color-orange-bg)', color: 'var(--color-orange)' }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
        >
          <AlertTriangle size={12} /> Low / Borderline
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[var(--color-text-secondary)] text-[11px] font-semibold">
        Reviewed
      </span>
    );
  };

  const abnormalItems = (result?.analysis || []).filter(item =>
    ['critical', 'high', 'warning', 'low'].includes(String(item.status || '').toLowerCase())
  );

  return (
    <div
      style={{ background: 'var(--gradient-mint)' }}
      className="min-h-full flex flex-col relative pb-4"
    >
      {/* Large green leaf cluster at bottom right */}
      <svg
        viewBox="0 0 180 180"
        className="absolute bottom-0 right-0 w-44 h-44 opacity-20 pointer-events-none"
        aria-hidden="true"
      >
        <path d="M170 175C120 175 80 135 80 85C130 85 170 125 170 175Z" fill="var(--color-green-accent)" />
        <path d="M175 175C175 115 140 60 95 45C95 105 130 155 175 175Z" fill="var(--color-green-mid)" />
        <path d="M165 175C130 155 75 155 45 175Z" fill="var(--color-green-dark)" />
      </svg>

      {/* Header: dark green gradient with wavy bottom curve, white back arrow, centered title */}
      <GreenHeader title="Blood Report Analysis" onBack={onBack} />

      <div
        className="flex-1 overflow-y-auto px-4 pt-1 pb-8 space-y-5 relative z-10"
        style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* State: Upload / Idle */}
        {stage === 'idle' && (
          <>
            {/* Illustration with small sparkles & leaves */}
            <div className="relative flex flex-col items-center text-center pt-1">
              <div className="relative">
                <BloodTubeSvg className="w-28 h-28" />
                <Sparkles
                  size={14}
                  style={{ color: 'var(--color-green-accent)' }}
                  className="absolute top-2 right-1 opacity-75"
                />
                <Sparkles
                  size={11}
                  style={{ color: 'var(--color-red)' }}
                  className="absolute bottom-3 left-1 opacity-65"
                />
              </div>

              {/* Title, centered, two lines */}
              <h2 className="text-[22px] font-bold text-[var(--color-text-primary)] leading-tight mt-2">
                Upload Your
                <br />
                Blood Report
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
                Get instant insights with AI
              </p>
            </div>

            {/* Dashed Upload Box */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Tap to upload blood report PDF or image"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderRadius: 'var(--radius-card-lg)',
                borderColor: 'var(--color-green-accent)',
                boxShadow: 'var(--shadow-card)'
              }}
              className="w-full py-9 px-5 border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center active:scale-[0.99] transition-transform cursor-pointer"
            >
              <UploadCloud size={34} style={{ color: 'var(--color-green-accent)' }} />
              {file ? (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-green-dark)]">
                  <FileText size={15} />
                  <span className="truncate max-w-[230px]">{file.name}</span>
                </div>
              ) : (
                <>
                  <span className="text-sm font-bold text-[var(--color-text-primary)]">
                    Tap to Upload
                  </span>
                  <span className="text-xs text-[var(--color-text-secondary)]">
                    (PDF, Image)
                  </span>
                </>
              )}
            </button>

            {/* Consent line before first upload */}
            <label className="flex items-start gap-2.5 px-1 text-xs text-[var(--color-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 accent-[var(--color-green-accent)] w-4 h-4 shrink-0"
              />
              <span>
                I consent to AI extracting and summarizing values from my uploaded report for informational review.
              </span>
            </label>

            {file && (
              <PrimaryButton onClick={() => analyzeReport(file)} disabled={!consentChecked}>
                Analyze Blood Report
              </PrimaryButton>
            )}

            {/* What you'll get */}
            <section className="space-y-2.5 pt-1">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                What you&apos;ll get:
              </h3>
              <CheckList
                items={[
                  'Key Values Summary',
                  'Abnormal Levels Alert',
                  'Simple Explanation'
                ]}
              />
            </section>
          </>
        )}

        {/* State: Uploading / Analysing */}
        {(stage === 'uploading' || stage === 'analysing') && (
          <div className="space-y-4 pt-6">
            <div className="text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--color-green-dark)]">
                {stage === 'uploading' ? 'Uploading report...' : 'Analysing your report...'}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Extracting biomarkers and comparing reference ranges
              </p>
            </div>
            <Skeleton lines={3} />
            <Skeleton lines={4} />
          </div>
        )}

        {/* State: Error */}
        {stage === 'error' && (
          <div className="space-y-3 pt-4">
            <ErrorState
              message={error || 'Unable to analyze report.'}
              onRetry={() => (file ? analyzeReport(file) : fileInputRef.current?.click())}
            />
            <button
              type="button"
              onClick={resetAll}
              className="w-full py-2.5 text-xs font-semibold text-[var(--color-green-accent)] cursor-pointer"
            >
              Choose another file
            </button>
          </div>
        )}

        {/* State: Minimal Result View (Addition) */}
        {stage === 'success' && result && (
          <div className="space-y-4 pt-1">
            {/* Summary Card */}
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-green-accent)]">
                  Summary
                </span>
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-xs font-semibold text-[var(--color-green-accent)] cursor-pointer"
                >
                  Upload Another
                </button>
              </div>
              <p className="text-xs text-[var(--color-text-primary)] leading-relaxed">
                {result.summary}
              </p>
            </Card>

            {/* Abnormal Levels Highlight Card */}
            {abnormalItems.length > 0 && (
              <div
                style={{
                  backgroundColor: 'var(--color-red-bg)',
                  borderRadius: 'var(--radius-card)'
                }}
                className="p-4 border border-[var(--color-red)]/25 space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-red)]">
                  <AlertTriangle size={16} />
                  <span>Abnormal Levels ({abnormalItems.length})</span>
                </div>
                <div className="space-y-1">
                  {abnormalItems.map((ab, idx) => (
                    <div key={idx} className="text-xs text-[var(--color-text-primary)]">
                      <strong>{ab.biomarker}:</strong> {ab.value} {ab.unit}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Key Values List */}
            <section className="space-y-2.5">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                Key Values
              </h3>
              {(result.analysis || []).length > 0 ? (
                (result.analysis || []).map((item, idx) => (
                  <Card key={idx} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[var(--color-text-primary)]">
                          {item.biomarker}
                        </div>
                        {item.referenceRange && (
                          <div className="text-[10px] text-[var(--color-text-secondary)]">
                            Ref: {item.referenceRange}
                          </div>
                        )}
                      </div>
                      {getStatusChip(item.status)}
                    </div>
                    <div className="text-base font-bold text-[var(--color-text-primary)]">
                      {item.value}{' '}
                      <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                        {item.unit}
                      </span>
                    </div>
                  </Card>
                ))
              ) : (
                <Card className="p-5 text-center text-xs text-[var(--color-text-secondary)]">
                  No structured biomarkers were extracted from this file.
                </Card>
              )}
            </section>

            {/* Simple Explanation Card */}
            <Card className="p-4 space-y-2">
              <h3 className="text-xs font-bold text-[var(--color-text-primary)]">
                Simple Explanation
              </h3>
              <div className="space-y-1.5">
                {(result.analysis || []).some(a => a.explanation) ? (
                  (result.analysis || []).map((a, idx) =>
                    a.explanation ? (
                      <p key={idx} className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                        <strong className="text-[var(--color-text-primary)]">{a.biomarker}:</strong>{' '}
                        {a.explanation}
                      </p>
                    ) : null
                  )
                ) : (
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    {result.summary}
                  </p>
                )}
              </div>
            </Card>

            {/* Save to History */}
            <PrimaryButton
              icon={Download}
              onClick={handleSaveToHistory}
              disabled={isSaving || savedToHistory}
            >
              {savedToHistory
                ? 'Saved to History'
                : isSaving
                  ? 'Saving...'
                  : 'Save to History'}
            </PrimaryButton>

            {/* Mandatory Disclaimer */}
            <div
              style={{ backgroundColor: 'var(--color-mint-start)' }}
              className="p-3 rounded-2xl text-[11px] text-[var(--color-text-secondary)] text-center"
            >
              {DISCLAIMER}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
