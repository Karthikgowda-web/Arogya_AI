import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ScanLine,
  CloudUpload,
  Pill,
  Download,
  Camera,
  Trash2,
  Check,
  AlertTriangle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import {
  GreenHeader,
  Card,
  PrimaryButton,
  Skeleton,
  EmptyState,
  ErrorState,
  BottomSheet
} from './shared';

export default function ScanPrescriptionScreen({
  onBack,
  onSaved,
  authUser,
  userAllergies = ''
}) {
  const { i18n } = useTranslation();
  const { activeProfileContext, showToast, triggerRefresh } = useAppContext();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [cameraStatus, setCameraStatus] = useState('initializing'); // 'initializing' | 'ready' | 'denied'
  const [lastFile, setLastFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrError, setOcrError] = useState(null);
  const [extractedMeds, setExtractedMeds] = useState([]);
  const [scanMeta, setScanMeta] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showReminderConfirm, setShowReminderConfirm] = useState(false);

  // Initialize rear camera preview
  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('denied');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraStatus('ready');
    } catch (err) {
      console.warn('[ScanPrescription] Camera permission denied or unavailable:', err.message);
      setCameraStatus('denied');
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [startCamera]);

  // Upload image to POST /api/ocr
  const processFile = async (file) => {
    if (!file) return;
    setLastFile(file);
    setIsProcessing(true);
    setOcrError(null);

    const formData = new FormData();
    formData.append('image', file);
    formData.append('language', i18n.language || 'en');
    if (authUser?._id || authUser?.id) {
      formData.append('userId', authUser._id || authUser.id);
    }
    if (activeProfileContext && authUser && activeProfileContext._id !== (authUser._id || authUser.id)) {
      formData.append('dependentId', activeProfileContext._id);
    }

    try {
      const response = await api.post('/ocr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const data = response.data?.success ? response.data.data : response.data;
      const rawMeds = data?.medications || data?.medicines || [];
      const normalized = rawMeds.map((m, idx) => ({
        id: `ext-${Date.now()}-${idx}`,
        name: m.name || '',
        dosage: m.dosage || '',
        frequency: m.frequency || '1-0-1',
        foodRelation: m.instructions || m.instruction || 'After Food',
        duration: m.duration || '5 days',
        confidence: m.confidence
      }));
      setExtractedMeds(normalized);
      setScanMeta(data);
      if (normalized.length === 0) {
        showToast('No medicines detected. Try a clearer photo.', 'error');
      }
    } catch (err) {
      console.error('[ScanPrescription] OCR error:', err);
      const msg = err.response?.data?.error || err.response?.data?.message || 'Could not read prescription. Please try another photo.';
      setOcrError(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  // Capture frame from live video stream
  const handleCapture = () => {
    if (!videoRef.current || cameraStatus !== 'ready') return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `prescription-${Date.now()}.jpg`, { type: 'image/jpeg' });
        processFile(file);
      }
    }, 'image/jpeg', 0.92);
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleEditField = (id, field, val) => {
    setExtractedMeds(prev => prev.map(m => (m.id === id ? { ...m, [field]: val } : m)));
  };

  const handleDeleteMed = (id) => {
    setExtractedMeds(prev => prev.filter(m => m.id !== id));
  };

  // Save to History & optionally create reminders
  const handleSaveToHistory = async () => {
    if (extractedMeds.length === 0 || isSaving) return;
    setIsSaving(true);
    try {
      const uid = authUser?._id || authUser?.id;
      const isDependent = activeProfileContext && uid && activeProfileContext._id !== uid;

      await api.post('/reminders/bulk-schedule', {
        prescriptionDate: new Date().toISOString().split('T')[0],
        medications: extractedMeds.map(m => ({
          name: m.name,
          dosage: m.dosage ? `${m.dosage}${m.foodRelation ? ` (${m.foodRelation})` : ''}` : m.foodRelation,
          frequency: m.frequency,
          duration: m.duration
        })),
        ...(isDependent ? { dependentId: activeProfileContext._id } : {})
      });

      triggerRefresh();
      showToast('Prescription saved to History & Reminders!', 'success');
      setShowReminderConfirm(true);
    } catch (err) {
      console.error('[ScanPrescription] Save failed:', err);
      showToast(err.response?.data?.error || 'Failed to save prescription.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Allergy match check
  const allergyWarningMed = (() => {
    if (!userAllergies.trim() || extractedMeds.length === 0) return null;
    const tokens = userAllergies.split(/[,;]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
    return extractedMeds.find(m => tokens.some(t => m.name?.toLowerCase().includes(t)))?.name || null;
  })();

  return (
    <div
      style={{ backgroundColor: 'var(--color-surface)' }}
      className="h-[calc(100dvh-66px-env(safe-area-inset-bottom,0px))] flex flex-col overflow-hidden relative"
    >
      {/* Header: dark green gradient with wavy bottom, white back arrow, title */}
      <GreenHeader title="Scan Prescription" onBack={onBack} />

      {/* Top Half (~45% height): Live camera preview + dark translucent overlay + corner-bracket frame */}
      <div className="relative h-[43%] bg-[#0B1613] flex items-center justify-center overflow-hidden -mt-4 shrink-0">
        {cameraStatus === 'ready' ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : null}

        {/* Dark translucent overlay */}
        <div className="absolute inset-0 bg-black/45" />

        {cameraStatus === 'denied' ? (
          <div className="relative z-10 text-center px-6 space-y-2.5">
            <p className="text-white text-xs font-medium leading-relaxed">
              Camera access is unavailable or denied. You can upload a photo instead.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{ backgroundColor: 'var(--color-green-accent)' }}
              className="min-h-[40px] px-4 rounded-full text-white text-xs font-semibold cursor-pointer"
            >
              Upload image instead
            </button>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center justify-center gap-3">
            {/* Green corner-bracket scan frame */}
            <div className="relative w-56 h-36 flex flex-col items-center justify-center text-center px-4">
              <span
                style={{ borderColor: 'var(--color-green-accent)' }}
                className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] rounded-tl-xl"
              />
              <span
                style={{ borderColor: 'var(--color-green-accent)' }}
                className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] rounded-tr-xl"
              />
              <span
                style={{ borderColor: 'var(--color-green-accent)' }}
                className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] rounded-bl-xl"
              />
              <span
                style={{ borderColor: 'var(--color-green-accent)' }}
                className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] rounded-br-xl"
              />
              <ScanLine size={28} className="text-white mb-2" />
              <p className="text-white text-[11px] font-medium leading-snug">
                Align the prescription within the frame
              </p>
            </div>

            {/* Small round capture button added inside camera area */}
            <button
              type="button"
              onClick={handleCapture}
              disabled={cameraStatus !== 'ready' || isProcessing}
              aria-label="Capture prescription photo"
              style={{ backgroundColor: 'var(--color-green-accent)' }}
              className="w-12 h-12 rounded-full border-4 border-white/80 text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
            >
              <Camera size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Sheet: white, large rounded top corners, overlapping camera by 16px */}
      <div
        style={{
          backgroundColor: 'var(--color-surface)',
          borderTopLeftRadius: 'var(--radius-card-lg)',
          borderTopRightRadius: 'var(--radius-card-lg)',
          boxShadow: '0 -8px 24px rgba(16, 90, 60, 0.12)',
          paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))'
        }}
        className="relative z-20 -mt-4 flex-1 flex flex-col px-4 pt-4 overflow-y-auto space-y-4"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInput}
          className="hidden"
        />

        {/* Mint "Or Upload Image" button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
          style={{
            backgroundColor: 'var(--color-mint-start)',
            borderRadius: 'var(--radius-button)'
          }}
          className="w-full py-3.5 px-4 flex flex-col items-center justify-center gap-1 border border-[var(--color-green-accent)]/25 active:scale-[0.99] transition-transform cursor-pointer"
        >
          <CloudUpload size={22} style={{ color: 'var(--color-green-accent)' }} />
          <span className="text-xs font-semibold text-[var(--color-text-primary)]">
            Or Upload Image
          </span>
        </button>

        {/* Short consent line before first upload */}
        {extractedMeds.length === 0 && !isProcessing && (
          <p className="text-[10px] text-[var(--color-text-secondary)] text-center -mt-2">
            By uploading, you consent to AI OCR reading your prescription for personal tracking.
          </p>
        )}

        {/* Allergy Match Warning */}
        {allergyWarningMed && (
          <div
            style={{ backgroundColor: 'var(--color-red-bg)', color: 'var(--color-red)' }}
            className="p-3 rounded-2xl text-xs font-semibold flex items-start gap-2"
          >
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>
              Alert: <strong>{allergyWarningMed}</strong> may match your recorded allergy ({userAllergies}).
            </span>
          </div>
        )}

        {/* Extracted Medicines Header Row */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">
            Extracted Medicines
          </h2>
          {extractedMeds.length > 0 && (
            <button
              type="button"
              onClick={() => setIsEditing(v => !v)}
              style={{ color: 'var(--color-green-accent)' }}
              className="text-xs font-semibold inline-flex items-center gap-1 min-h-[36px] px-1 cursor-pointer"
            >
              {isEditing ? (
                <>
                  <Check size={14} /> Done
                </>
              ) : (
                'Edit →'
              )}
            </button>
          )}
        </div>

        {/* 4 States: Processing, Error, Empty, Success */}
        {isProcessing ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[var(--color-green-accent)] text-center">
              Reading your prescription...
            </p>
            <Skeleton lines={2} />
            <Skeleton lines={2} />
          </div>
        ) : ocrError ? (
          <div className="space-y-2.5">
            <ErrorState message={ocrError} onRetry={() => lastFile && processFile(lastFile)} />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 text-xs font-semibold text-[var(--color-green-accent)] cursor-pointer"
            >
              Try another photo
            </button>
          </div>
        ) : extractedMeds.length === 0 ? (
          <EmptyState
            icon={Pill}
            title="No medicines extracted yet"
            description="Scan or upload a prescription to see medicines here"
          />
        ) : (
          <div className="space-y-2.5">
            {extractedMeds.map((med, idx) => {
              const isBlue = idx % 2 === 0;
              const pillBg = isBlue ? 'var(--color-blue-bg)' : 'var(--color-orange-bg)';
              const pillFg = isBlue ? 'var(--color-blue)' : 'var(--color-orange)';
              const lowConfidence = med.confidence !== undefined && med.confidence < 0.75;

              return (
                <div
                  key={med.id}
                  style={{
                    backgroundColor: 'var(--color-mint-start)',
                    borderRadius: 'var(--radius-card)'
                  }}
                  className="p-3.5"
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={med.name}
                          onChange={e => handleEditField(med.id, 'name', e.target.value)}
                          placeholder="Medicine & strength"
                          className="flex-1 bg-[var(--color-surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)]"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteMed(med.id)}
                          aria-label={`Delete ${med.name || 'medicine'}`}
                          style={{ color: 'var(--color-red)' }}
                          className="w-10 h-10 rounded-xl bg-[var(--color-surface)] flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          value={med.dosage}
                          onChange={e => handleEditField(med.id, 'dosage', e.target.value)}
                          placeholder="Strength"
                          className="bg-[var(--color-surface)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[11px]"
                        />
                        <input
                          type="text"
                          value={med.frequency}
                          onChange={e => handleEditField(med.id, 'frequency', e.target.value)}
                          placeholder="1-0-1"
                          className="bg-[var(--color-surface)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[11px]"
                        />
                        <input
                          type="text"
                          value={med.foodRelation}
                          onChange={e => handleEditField(med.id, 'foodRelation', e.target.value)}
                          placeholder="After Food"
                          className="bg-[var(--color-surface)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[11px]"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div
                        style={{ backgroundColor: pillBg, color: pillFg }}
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                      >
                        <Pill size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[var(--color-text-primary)] truncate">
                            {med.name} {med.dosage ? med.dosage : ''}
                          </span>
                          {lowConfidence && (
                            <span
                              style={{ backgroundColor: 'var(--color-orange-bg)', color: 'var(--color-orange)' }}
                              className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
                            >
                              Please check
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5 truncate">
                          {med.frequency} {med.foodRelation ? `(${med.foodRelation})` : ''}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Primary Button: Save to History */}
        <div className="pt-1 mt-auto">
          <PrimaryButton
            icon={Download}
            onClick={handleSaveToHistory}
            disabled={extractedMeds.length === 0 || isSaving}
          >
            {isSaving ? 'Saving to History...' : 'Save to History'}
          </PrimaryButton>
        </div>

        {scanMeta?.summarySentence && extractedMeds.length > 0 && (
          <p className="text-[10px] text-[var(--color-text-secondary)] text-center">
            This is general advice. Always consult a doctor for proper diagnosis.
          </p>
        )}
      </div>

      {/* Offer creating / viewing reminders after save */}
      <BottomSheet
        isOpen={showReminderConfirm}
        onClose={() => {
          setShowReminderConfirm(false);
          onSaved?.('home');
        }}
        title="Saved to History"
        subtitle="Create reminders for these medicines?"
      >
        <div className="space-y-3">
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            Your prescription has been saved and daily dose slots were created. Would you like to review or adjust reminder times now?
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShowReminderConfirm(false);
                onSaved?.('home');
              }}
              className="flex-1 btn-secondary text-xs"
            >
              Back to Home
            </button>
            <div className="flex-1">
              <PrimaryButton
                onClick={() => {
                  setShowReminderConfirm(false);
                  onSaved?.('meds');
                }}
              >
                View Reminders
              </PrimaryButton>
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
