import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Download, 
  Copy, 
  Check, 
  ArrowRight, 
  Lock, 
  RefreshCw, 
  FileCode2, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Share2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import api from '../api';

// ── Deterministic SVG QR Code Generator for ABHA ─────────────────────────────
const AbhaQrCode = ({ value = 'ABHA:91-1234-5678-9012', size = 110 }) => {
  // Generate a reproducible bit grid based on value string hash
  const gridSize = 21;
  const hash = value.split('').reduce((acc, char, i) => acc + char.charCodeAt(0) * (i + 1), 0);
  
  const isFinder = (r, c) => {
    // Top-left finder (7x7)
    if (r < 7 && c < 7) {
      if (r === 0 || r === 6 || c === 0 || c === 6) return true;
      if (r >= 2 && r <= 4 && c >= 2 && c <= 4) return true;
      return false;
    }
    // Top-right finder (7x7)
    if (r < 7 && c >= gridSize - 7) {
      const oc = c - (gridSize - 7);
      if (r === 0 || r === 6 || oc === 0 || oc === 6) return true;
      if (r >= 2 && r <= 4 && oc >= 2 && oc <= 4) return true;
      return false;
    }
    // Bottom-left finder (7x7)
    if (r >= gridSize - 7 && c < 7) {
      const or = r - (gridSize - 7);
      if (or === 0 || or === 6 || c === 0 || c === 6) return true;
      if (or >= 2 && or <= 4 && c >= 2 && c <= 4) return true;
      return false;
    }
    return false;
  };

  const isModule = (r, c) => {
    if (isFinder(r, c)) return true;
    if (r <= 7 && c <= 7) return false;
    if (r <= 7 && c >= gridSize - 8) return false;
    if (r >= gridSize - 8 && c <= 7) return false;
    if (r === 8 && c % 2 === 0) return true;
    if (c === 8 && r % 2 === 0) return true;
    // Data cell pseudo-randomness seeded by string hash
    const bit = ((hash * (r + 1) * 31 + (c + 1) * 17) ^ (r * c)) % 11;
    return bit < 5;
  };

  const cellSize = 100 / gridSize;

  return (
    <div 
      className="bg-white p-2 rounded-xl border border-emerald-100 shadow-sm flex flex-col items-center justify-center shrink-0" 
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {Array.from({ length: gridSize }).map((_, r) =>
          Array.from({ length: gridSize }).map((_, c) => {
            if (!isModule(r, c)) return null;
            return (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize - 0.2}
                height={cellSize - 0.2}
                fill="#063D28"
                rx={0.6}
              />
            );
          })
        )}
      </svg>
      <div className="text-[7.5px] font-bold text-[#063D28] tracking-widest uppercase mt-0.5">
        ABDM NRCES
      </div>
    </div>
  );
};

export default function AbhaCardModal({ isOpen, onClose, onVerified, initialUser }) {
  // Stepper state: 'step1' (Aadhaar), 'step2' (OTP), 'verified' (Card & Locker)
  const [step, setStep] = useState('step1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form Inputs
  const [aadhaarInput, setAadhaarInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [txnId, setTxnId] = useState('');
  const [maskedAadhaar, setMaskedAadhaar] = useState('');
  const [countdown, setCountdown] = useState(600);

  // ABHA details
  const [abhaData, setAbhaData] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  // FHIR Export & Preview
  const [fhirBundle, setFhirBundle] = useState(null);
  const [isExportingFhir, setIsExportingFhir] = useState(false);
  const [showFhirDrawer, setShowFhirDrawer] = useState(false);
  const [fhirCopied, setFhirCopied] = useState(false);

  // On open, check if user already has verified ABHA
  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSuccessMsg(null);

    const checkAbhaStatus = async () => {
      setLoading(true);
      try {
        const res = await api.get('/abha/profile');
        if (res.data?.success && res.data?.isAbhaVerified && res.data?.abhaDetails) {
          setAbhaData({
            ...res.data.abhaDetails,
            userName: res.data.user?.name || initialUser?.name || 'Citizen User',
            phoneNumber: res.data.user?.phoneNumber || initialUser?.phoneNumber
          });
          setStep('verified');
        } else {
          setStep('step1');
        }
      } catch (err) {
        // Fallback: If not verified yet, stay in step 1
        setStep('step1');
      } finally {
        setLoading(false);
      }
    };

    checkAbhaStatus();
  }, [isOpen]);

  // Countdown timer for OTP
  useEffect(() => {
    if (step !== 'step2' || countdown <= 0) return;
    const interval = setInterval(() => setCountdown(prev => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [step, countdown]);

  if (!isOpen) return null;

  // Format Aadhaar with spaces (XXXX XXXX XXXX)
  const handleAadhaarChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setAadhaarInput(formatted);
  };

  // Step 1: Request Aadhaar OTP
  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    const cleaned = aadhaarInput.replace(/\s/g, '');
    if (cleaned.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/abha/generate-otp', { aadhaarNumber: cleaned });
      if (res.data?.success) {
        setTxnId(res.data.txnId);
        setMaskedAadhaar(res.data.maskedAadhaar);
        setCountdown(600);
        setStep('step2');
        setSuccessMsg(res.data.message || 'OTP sent successfully!');
      } else {
        setError(res.data?.error || 'Failed to generate Aadhaar OTP.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not communicate with ABDM Gateway.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP & Create ABHA
  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    if (!otpInput || otpInput.trim().length < 6) {
      setError('Please enter the 6-digit OTP received (Demo: 123456).');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/abha/verify-otp', {
        txnId,
        otp: otpInput.trim()
      });

      if (res.data?.success) {
        const details = {
          ...res.data.abhaDetails,
          userName: res.data.kycProfile?.name || initialUser?.name || 'Citizen Patient',
          phoneNumber: res.data.kycProfile?.mobile || initialUser?.phoneNumber
        };
        setAbhaData(details);
        setStep('verified');
        setSuccessMsg('🎉 ABHA ID successfully created and linked with Aadhaar e-KYC!');
        if (onVerified) onVerified(details);
      } else {
        setError(res.data?.error || 'OTP verification failed.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Invalid OTP. Please use demo OTP: 123456');
    } finally {
      setLoading(false);
    }
  };

  // 1-Click Sandbox Test Helper
  const handleDemoFill = () => {
    setAadhaarInput('5544 3322 1100');
    setError(null);
  };

  const handleDemoOtpFill = () => {
    setOtpInput('123456');
    setError(null);
  };

  // Copy to clipboard helper
  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Export ABDM-compliant FHIR R4 Health Record
  const handleExportFhir = async () => {
    setIsExportingFhir(true);
    setError(null);
    try {
      const res = await api.post('/abha/export-fhir', {
        abhaAddress: abhaData?.abhaAddress
      });

      if (res.data?.success && res.data?.bundle) {
        setFhirBundle(res.data.bundle);
        setShowFhirDrawer(true);
      } else {
        setError('Failed to generate FHIR health record bundle.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not export FHIR Health Record.');
    } finally {
      setIsExportingFhir(false);
    }
  };

  // Download FHIR JSON file
  const handleDownloadFhirJson = () => {
    if (!fhirBundle) return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(fhirBundle, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `FHIR_ABDM_HealthRecord_${abhaData?.abhaNumber?.replace(/-/g, '_') || 'bundle'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Download Official Printable ABHA Card PDF
  const handleDownloadCardPdf = () => {
    if (!abhaData) return;
    try {
      const doc = new jsPDF({ unit: 'mm', format: [105, 148] }); // A6 Card Format
      const cardW = 105;

      // Header Ribbon (National Green with Tricolor accent)
      doc.setFillColor(6, 61, 40);
      doc.rect(0, 0, cardW, 26, 'F');
      
      // Saffron & Green Accent Lines
      doc.setFillColor(255, 153, 51); // Saffron
      doc.rect(0, 26, cardW, 1.5, 'F');
      doc.setFillColor(19, 136, 8); // India Green
      doc.rect(0, 27.5, cardW, 1.5, 'F');

      // Title & Emblem text
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('NATIONAL HEALTH AUTHORITY', cardW / 2, 8, { align: 'center' });
      doc.setFontSize(11);
      doc.text('Ayushman Bharat Health Account (ABHA)', cardW / 2, 14, { align: 'center' });
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text('Government of India · Digital Health Mission (ABDM)', cardW / 2, 20, { align: 'center' });

      // Profile Info
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(abhaData.userName || initialUser?.name || 'Citizen Patient', 10, 40);

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('ABHA NUMBER', 10, 48);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(6, 61, 40);
      doc.text(abhaData.abhaNumber || '91-XXXX-XXXX-XXXX', 10, 54);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('ABHA ADDRESS (PHR)', 10, 62);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 110, 86);
      doc.text(abhaData.abhaAddress || 'user@abdm', 10, 68);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`Gender: ${abhaData.gender || 'M'}    DOB: ${abhaData.dateOfBirth || '1995-01-01'}`, 10, 76);
      doc.text(`Linked Date: ${new Date(abhaData.linkedAt || Date.now()).toLocaleDateString('en-IN')}`, 10, 82);

      // Card QR Code Info Box
      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(68, 38, 27, 45, 3, 3, 'FD');
      doc.setFontSize(6.5);
      doc.setTextColor(15, 110, 86);
      doc.setFont('helvetica', 'bold');
      doc.text('ABDM SECURE QR', 81.5, 43, { align: 'center' });
      doc.setFontSize(6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Scan for EHR', 81.5, 78, { align: 'center' });
      doc.text('Consent & PHR', 81.5, 81, { align: 'center' });

      // Verification Badge Box
      doc.setFillColor(225, 245, 238);
      doc.roundedRect(10, 90, cardW - 20, 16, 3, 3, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(8, 80, 65);
      doc.text('✓ VERIFIED BY ABDM GATEWAY SANDBOX', cardW / 2, 97, { align: 'center' });
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.text('Aadhaar e-KYC Authentication · FHIR R4 Compliant Health Locker', cardW / 2, 102, { align: 'center' });

      // Disclaimer footer
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text('Issued by Aarogya AI ABDM Simulator. NRCES Document Standard.', cardW / 2, 140, { align: 'center' });

      doc.save(`ABHA_Digital_Health_Card_${(abhaData.userName || 'citizen').replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-[#E2EDE7] overflow-hidden my-6"
      >
        {/* National Tricolor Top Stripe */}
        <div className="h-1.5 w-full flex">
          <div className="h-full w-1/3 bg-[#FF9933]" />
          <div className="h-full w-1/3 bg-white" />
          <div className="h-full w-1/3 bg-[#138808]" />
        </div>

        {/* Header Bar */}
        <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#063D28] text-white flex items-center justify-center shadow-sm">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[14px] font-bold text-[#063D28]">ABDM Gateway</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-[#0F6E56]">
                  Sandbox
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Ayushman Bharat Digital Health Locker</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-200/60 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {/* Alerts / Error Messages */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-xs"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
                <span className="font-medium leading-relaxed">{error}</span>
              </motion.div>
            )}

            {successMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-800 text-xs"
              >
                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />
                <span className="font-medium leading-relaxed">{successMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ═══════════════════════════════════════════════════════════════════
              STEP 1: AADHAAR INPUT
              ═══════════════════════════════════════════════════════════════════ */}
          {step === 'step1' && (
            <div className="space-y-5">
              <div className="text-center pt-1">
                <div className="w-14 h-14 rounded-2xl bg-[#E1F5EE] text-[#063D28] mx-auto flex items-center justify-center mb-3">
                  <Lock size={26} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Link your ABHA Health Account</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Authenticate using your 12-digit Aadhaar number to create your ABDM-compliant Ayushman Bharat Health Account.
                </p>
              </div>

              {/* Sandbox Demo Info Pill */}
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-center justify-between text-xs">
                <div className="text-amber-800">
                  <span className="font-bold">Sandbox Mode:</span> Simulated UIDAI OTP gateway.
                </div>
                <button
                  type="button"
                  onClick={handleDemoFill}
                  className="px-2.5 py-1 bg-amber-200/80 hover:bg-amber-300 text-amber-900 font-semibold text-[11px] rounded-lg transition-colors cursor-pointer"
                >
                  Fill Demo (5544...)
                </button>
              </div>

              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    12-Digit Aadhaar Number
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={aadhaarInput}
                      onChange={handleAadhaarChange}
                      placeholder="0000 0000 0000"
                      maxLength={14}
                      className="w-full px-4 py-3.5 text-lg font-mono tracking-wider font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#063D28] focus:ring-2 focus:ring-[#063D28]/10 outline-none transition-all placeholder:text-slate-300"
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <Lock size={16} />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Your Aadhaar is protected under UIDAI privacy guidelines and encrypted in transit.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || aadhaarInput.replace(/\s/g, '').length !== 12}
                  className="w-full py-3.5 bg-[#063D28] hover:bg-[#042B1C] text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Requesting OTP from ABDM Gateway...
                    </>
                  ) : (
                    <>
                      Request Aadhaar OTP
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════
              STEP 2: OTP VERIFICATION
              ═══════════════════════════════════════════════════════════════════ */}
          {step === 'step2' && (
            <div className="space-y-5">
              <div className="text-center pt-1">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#0F6E56] mx-auto flex items-center justify-center mb-3">
                  <ShieldCheck size={26} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Verify Aadhaar OTP</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Enter 6-digit authentication code sent to Aadhaar-linked mobile for{' '}
                  <span className="font-semibold text-slate-800 font-mono">{maskedAadhaar}</span>
                </p>
              </div>

              {/* Demo Helper Pill */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                <div className="text-emerald-900">
                  <span className="font-bold">Sandbox Demo OTP:</span> Use <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-300">123456</span>
                </div>
                <button
                  type="button"
                  onClick={handleDemoOtpFill}
                  className="px-2.5 py-1 bg-emerald-200 hover:bg-emerald-300 text-emerald-900 font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                >
                  Auto-fill 123456
                </button>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    6-Digit One Time Password (OTP)
                  </label>
                  <input
                    type="text"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    maxLength={6}
                    className="w-full text-center px-4 py-3.5 text-2xl font-mono tracking-[0.4em] font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#063D28] focus:ring-2 focus:ring-[#063D28]/10 outline-none transition-all placeholder:text-slate-300"
                  />
                  <div className="flex justify-between items-center text-[11px] text-slate-500 mt-2">
                    <span>
                      Expires in: <strong className="font-mono text-slate-700">{Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep('step1')}
                      className="text-[#063D28] font-bold hover:underline"
                    >
                      Change Aadhaar Number
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otpInput.length < 6}
                  className="w-full py-3.5 bg-[#063D28] hover:bg-[#042B1C] text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Authenticating with ABDM Registry...
                    </>
                  ) : (
                    <>
                      Verify &amp; Create ABHA ID
                      <CheckCircle2 size={16} />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════
              STEP 3 / VERIFIED STATE: OFFICIAL ABHA DIGITAL HEALTH CARD
              ═══════════════════════════════════════════════════════════════════ */}
          {step === 'verified' && abhaData && (
            <div className="space-y-4">
              {/* ── Official ABHA Digital Health Card ──────────────────────── */}
              <div 
                id="abha-card-render"
                className="relative rounded-2xl p-5 text-white overflow-hidden shadow-xl border border-emerald-800/40"
                style={{
                  background: 'linear-gradient(135deg, #042B1C 0%, #063D28 45%, #0B4F35 100%)'
                }}
              >
                {/* Background Watermark Pattern */}
                <div className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />
                <div className="absolute top-0 right-0 w-32 h-32 bg-radial from-white/10 to-transparent pointer-events-none" />

                {/* Card Top: National Emblem & Authority Title */}
                <div className="flex items-start justify-between border-b border-white/15 pb-3">
                  <div>
                    <div className="text-[9px] font-semibold tracking-wider text-emerald-200/90 uppercase">
                      राष्ट्रीय स्वास्थ्य प्राधिकरण · National Health Authority
                    </div>
                    <div className="text-[15px] font-black tracking-wide text-white flex items-center gap-2 mt-0.5">
                      <span>ABHA</span>
                      <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-white/20 text-emerald-100">
                        Digital Health Card
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-mono text-emerald-300/80">Govt. of India</span>
                    <div className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center ml-auto mt-0.5">
                      <ShieldCheck size={14} className="text-emerald-300" />
                    </div>
                  </div>
                </div>

                {/* Card Body: Patient Info & QR Code */}
                <div className="mt-4 flex items-center justify-between gap-4">
                  {/* Left Column: Details */}
                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div>
                      <div className="text-[10px] text-emerald-200/70 uppercase tracking-wider font-semibold">
                        Citizen Name
                      </div>
                      <div className="text-base font-bold text-white truncate">
                        {abhaData.userName || initialUser?.name || 'Citizen Patient'}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-emerald-200/70 uppercase tracking-wider font-semibold">
                        ABHA Number
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono font-bold tracking-wider text-emerald-100">
                          {abhaData.abhaNumber || '91-XXXX-XXXX-XXXX'}
                        </span>
                        <button
                          onClick={() => copyToClipboard(abhaData.abhaNumber, 'number')}
                          className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-emerald-200 transition-colors"
                          title="Copy ABHA Number"
                        >
                          {copiedField === 'number' ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-emerald-200/70 uppercase tracking-wider font-semibold">
                        ABHA Address (PHR)
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-emerald-300 truncate font-mono">
                          {abhaData.abhaAddress || 'user@abdm'}
                        </span>
                        <button
                          onClick={() => copyToClipboard(abhaData.abhaAddress, 'address')}
                          className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-emerald-200 transition-colors"
                          title="Copy ABHA Address"
                        >
                          {copiedField === 'address' ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-[10px] text-emerald-200/90 font-medium pt-0.5">
                      <span>Gender: <strong>{abhaData.gender || 'M'}</strong></span>
                      <span>DOB: <strong>{abhaData.dateOfBirth || '1995-01-01'}</strong></span>
                    </div>
                  </div>

                  {/* Right Column: Crisp ABHA QR Code */}
                  <div className="shrink-0 flex flex-col items-center">
                    <AbhaQrCode 
                      value={`ABHA:${abhaData.abhaNumber || ''}|${abhaData.abhaAddress || ''}`} 
                      size={96} 
                    />
                    <span className="text-[8px] text-emerald-200/70 mt-1 font-mono">Scan for Records</span>
                  </div>
                </div>

                {/* Card Footer: Verified Badge */}
                <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-1.5 bg-[#0F6E56]/70 px-2.5 py-1 rounded-full border border-emerald-400/30 text-emerald-100 font-bold">
                    <CheckCircle2 size={12} className="text-emerald-300" />
                    <span>Verified by ABDM Sandbox</span>
                  </div>
                  <span className="text-emerald-200/70 text-[9px]">
                    Linked: {new Date(abhaData.linkedAt || Date.now()).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              {/* ── Action Buttons ────────────────────────────────────────── */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {/* Download PDF Card */}
                <button
                  type="button"
                  onClick={handleDownloadCardPdf}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download size={14} className="text-[#063D28]" />
                  Download Card (PDF)
                </button>

                {/* Export FHIR Health Locker */}
                <button
                  type="button"
                  onClick={handleExportFhir}
                  disabled={isExportingFhir}
                  className="py-2.5 px-3 bg-[#063D28] hover:bg-[#042B1C] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {isExportingFhir ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Generating FHIR...
                    </>
                  ) : (
                    <>
                      <FileCode2 size={14} />
                      Export FHIR Record
                    </>
                  )}
                </button>
              </div>

              {/* ── FHIR R4 Health Locker Drawer / Modal ─────────────────── */}
              {fhirBundle && (
                <div className="mt-3 border border-emerald-200 bg-emerald-50/50 rounded-2xl overflow-hidden">
                  <div 
                    onClick={() => setShowFhirDrawer(!showFhirDrawer)}
                    className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-emerald-100/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#063D28] text-white flex items-center justify-center">
                        <FileCode2 size={14} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#063D28]">FHIR R4 Digital Health Locker Bundle</div>
                        <div className="text-[10px] text-slate-500 font-mono">NRCES DocumentBundle · {fhirBundle.entry?.length || 0} Resources</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-[#0F6E56] bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                        ABDM Compliant
                      </span>
                      {showFhirDrawer ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </div>
                  </div>

                  {showFhirDrawer && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      className="p-3 border-t border-emerald-100 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">Payload Preview:</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(JSON.stringify(fhirBundle, null, 2));
                              setFhirCopied(true);
                              setTimeout(() => setFhirCopied(false), 2000);
                            }}
                            className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 flex items-center gap-1 hover:bg-slate-50 cursor-pointer"
                          >
                            {fhirCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                            {fhirCopied ? 'Copied' : 'Copy JSON'}
                          </button>
                          <button
                            onClick={handleDownloadFhirJson}
                            className="px-2.5 py-1 bg-[#063D28] text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 hover:bg-[#042B1C] cursor-pointer"
                          >
                            <Download size={12} />
                            Download .json
                          </button>
                        </div>
                      </div>

                      <pre className="max-h-48 overflow-y-auto p-2.5 bg-slate-900 text-emerald-400 font-mono text-[10px] rounded-xl border border-slate-800 leading-relaxed">
                        {JSON.stringify(fhirBundle, null, 2)}
                      </pre>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Reset simulator link */}
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStep('step1');
                    setAadhaarInput('');
                    setOtpInput('');
                    setFhirBundle(null);
                  }}
                  className="text-[11px] text-slate-400 hover:text-slate-600 font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <RefreshCw size={11} /> Re-test ABDM Gateway simulator with new Aadhaar
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
