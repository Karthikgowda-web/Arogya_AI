import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, Loader2, Upload, FileCheck, Pill, Stethoscope, ClipboardList, ShieldAlert, Globe } from 'lucide-react';
import api from '../api';

// Helper to bold medication names automatically in a summary text
const highlightMedications = (text, medications) => {
  if (!text || !medications || medications.length === 0) return text;
  
  const names = medications
    .map(med => med.name)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
    
  if (names.length === 0) return text;

  const escapedNames = names.map(name => name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
  const regex = new RegExp(`(${escapedNames.join('|')})`, 'gi');

  const parts = text.split(regex);
  return parts.map((part, index) => {
    const isMatch = names.some(name => name.toLowerCase() === part.toLowerCase());
    return isMatch ? <strong key={index} className="font-extrabold text-sky-950 underline decoration-sky-300 decoration-2">{part}</strong> : part;
  });
};

const PrescriptionModal = ({ isOpen, onClose, isInline }) => {
  const [status, setStatus] = useState('idle'); // idle, uploading, processing, result
  const [result, setResult] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [interactionAlerts, setInteractionAlerts] = useState([]);
  const [showToastNotification, setShowToastNotification] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [testCountdown, setTestCountdown] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [originalSummary, setOriginalSummary] = useState('');
  const [translatedSummary, setTranslatedSummary] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  // New state for full report translation
  const [translatedData, setTranslatedData] = useState(null);
  const [isFullTranslating, setIsFullTranslating] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      setErrorMessage(null);
      uploadPrescription(file);
    }
  };

  const uploadPrescription = async (file) => {
    setLoading(true);
    setStatus('processing');
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
      const response = await api.post('/ocr', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });

      const responseData = response.data.success ? response.data.data : response.data;
      setResult(responseData);
      setStatus('result');
      
      // Extract the AI Smart Summary (field name is summarySentence)
      const summary = responseData.summarySentence || '';
      setOriginalSummary(summary);
      setTranslatedSummary(summary);

      // Process drug interactions automatically
      const medications = responseData.medications || responseData.medicines || [];
      const drugNames = medications.map(m => m.name).filter(Boolean);
      if (drugNames.length > 1) {
        api.post('/interactions', { drugs: drugNames })
          .then(res => {
            if (res.data && res.data.alerts) {
              setInteractionAlerts(res.data.alerts);
            }
          })
          .catch(err => console.error('Interactions API error:', err));
      }
    } catch (err) {
      console.error('[PrescriptionModal Scan Error]:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message
      });
      const serverMsg = err.response?.data?.error || err.response?.data?.message || err.message;
      setErrorMessage(`Scan failed: ${serverMsg}`);
      setStatus('idle');
    } finally {
      setLoading(false);
    }
  };

  const handleLanguageChange = async (e) => {
    const lang = e.target.value;
    setSelectedLanguage(lang);

    // Reset previous full translation data when switching languages
    setTranslatedData(null);

    if (lang === 'English') {
      // Revert to original English view
      setTranslatedSummary(originalSummary);
      return;
    }

    // Full report translation (except for Arabic which still uses same endpoint)
    if (!result) {
      console.warn('No OCR result available for full translation');
      setTranslatedSummary('');
      return;
    }

    setIsFullTranslating(true);
    try {
      const payload = {
        doctorDetails: result.doctorName || result.doctorDetails || '',
        diagnosis: result.diagnosis || '',
        summarySentence: result.summarySentence || originalSummary,
        medications: result.medications || result.medicines || [],
        targetLanguage: lang,
      };
      console.log('Sending full translation payload to backend:', payload);
      const response = await api.post('/translate-all', payload);
      console.log('Received full translation response from backend:', response.data);
      // The endpoint returns the same structure with translated strings
      setTranslatedData(response.data);
      // Also update the summary card for quick visual feedback
      setTranslatedSummary(response.data.summarySentence || response.data.summary || '');
    } catch (err) {
      console.error('Full translation error in frontend:', err);
      setTranslatedData(null);
    } finally {
      setIsFullTranslating(false);
    }
  };

  const reset = () => {
    setStatus('idle');
    setResult(null);
    setPreview(null);
    setLoading(false);
    setErrorMessage(null);
    setInteractionAlerts([]);
    setShowToastNotification(false);
  };

  const activateReminders = () => {
    console.log('Current Permission:', Notification.permission);
    if (Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        console.log('New permission:', permission);
        if (permission === 'denied') triggerFallbackToast();
      });
    } else if (Notification.permission === 'denied') {
      triggerFallbackToast();
    } else {
      triggerFallbackToast(); // For demonstration if granted
    }
  };

  const triggerFallbackToast = () => {
    setToastMessage('⏰ Aarogya+ Reminder: Time to take your medications!');
    setShowToastNotification(true);
    setTimeout(() => {
      setShowToastNotification(false);
    }, 5000);
  };

  const handleTestTrigger = () => {
    if (testCountdown !== null) return;
    let count = 5;
    setTestCountdown(count);

    const intervalId = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setTestCountdown(count);
      } else {
        clearInterval(intervalId);
        setTestCountdown(null);

        if (Notification.permission === 'granted') {
          new Notification('Aarogya + Alert', { body: 'Dose Reminder: Take Paracetamol 650mg now.' });
        }

        triggerFallbackToast();
      }
    }, 1000);
  };

  const renderMain = () => (
    <>
      {status === 'idle' && (
        <div className="flex flex-col space-y-6">
          {errorMessage && (
            <div className="w-full p-4 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm font-medium">
              {errorMessage}
            </div>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept="image/*"
          />
          <div 
            onClick={() => fileInputRef.current.click()}
            className="cursor-pointer rounded-3xl p-8 flex flex-col items-center justify-center text-center gap-4 bg-white/50 hover:bg-white/80 transition-all min-h-[200px]"
            style={{ border: '1.5px dashed rgba(10,77,60,.2)' }}
          >
            <div className="p-4 rounded-full bg-[var(--g5)] text-[var(--g1)]">
              <Upload size={32} />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-sm text-[var(--g1)] font-display">Choose image or take photo</p>
              <p className="text-xs font-body" style={{ color: 'var(--muted)' }}>PNG, JPG, PDF up to 10MB</p>
            </div>
          </div>
        </div>
      )}

      {status === 'processing' && (
        <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
          {preview && (
            <div className="w-32 h-44 rounded-xl overflow-hidden border-2 shadow-lg mb-4" style={{ borderColor: 'rgba(10, 77, 60, 0.15)' }}>
              <img src={preview} alt="Preview" className="w-full h-full object-cover grayscale opacity-50" />
            </div>
          )}
          <Loader2 size={48} className="animate-spin mx-auto" style={{ color: 'var(--g1)' }} />
          <div className="space-y-2">
            <h4 className="text-xl font-bold font-display" style={{ color: 'var(--g1)' }}>AI OCR Reading...</h4>
            <p className="text-sm font-medium" style={{ color: 'var(--muted)' }}>GPT-4o Vision is digitizing your note.</p>
          </div>
        </div>
      )}

      {status === 'result' && result && (
        <div className="w-full space-y-6 text-left">
          {/* Image Preview */}
          {preview && (
            <div className="flex justify-center">
              <div className="w-28 h-40 rounded-xl overflow-hidden border-2 shadow-md shrink-0" style={{ borderColor: 'rgba(10, 77, 60, 0.15)' }}>
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              </div>
            </div>
          )}

          {/* Three dynamic info pills at the top */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-2xl border shadow-sm text-center flex flex-col justify-center min-w-0" style={{ background: 'var(--cream)', borderColor: 'rgba(10, 77, 60, 0.1)' }}>
              <span className="text-[9px] font-bold uppercase tracking-tight" style={{ color: 'var(--muted)' }}>Doctor</span>
              <span className="text-[11px] font-bold truncate mt-0.5 font-display" style={{ color: 'var(--g1)' }} title={translatedData?.doctorDetails ?? (result.doctorName || result.doctorDetails)}>
                {translatedData?.doctorDetails ?? (result.doctorName || result.doctorDetails || 'Not specified')}
              </span>
            </div>
            <div className="p-3 rounded-2xl border shadow-sm text-center flex flex-col justify-center min-w-0" style={{ background: 'var(--cream)', borderColor: 'rgba(10, 77, 60, 0.1)' }}>
              <span className="text-[9px] font-bold uppercase tracking-tight" style={{ color: 'var(--muted)' }}>Diagnosis</span>
              <span className="text-[11px] font-bold truncate mt-0.5 font-display" style={{ color: 'var(--g1)' }} title={translatedData?.diagnosis ?? result.diagnosis}>
                {translatedData?.diagnosis ?? (result.diagnosis || 'Not specified')}
              </span>
            </div>
            <div className="p-3 rounded-2xl border shadow-sm text-center flex flex-col justify-center min-w-0" style={{ background: 'var(--cream)', borderColor: 'rgba(10, 77, 60, 0.1)' }}>
              <span className="text-[9px] font-bold uppercase tracking-tight" style={{ color: 'var(--muted)' }}>Meds Qty</span>
              <span className="text-[11px] font-bold mt-0.5 font-display" style={{ color: 'var(--g1)' }}>
                {(() => {
                  const medications = result.medications || result.medicines || [];
                  return `${medications.length} ${medications.length === 1 ? 'Med' : 'Meds'}`;
                })()}
              </span>
            </div>
          </div>

          {/* AI Smart Summary Container - Styled soft-green using var(--g5) and var(--mint) */}
          {(() => {
            const summaryText = translatedData ? translatedData.summarySentence : translatedSummary;
            const medications = result.medications || result.medicines || [];
            if (!summaryText) return null;
            return (
              <div className="w-full p-4 rounded-2xl border shadow-sm space-y-2" style={{ background: 'var(--g5)', borderColor: 'var(--mint)' }}>
                <div className="flex items-center gap-1.5 font-extrabold text-[10px] uppercase tracking-wider" style={{ color: 'var(--g1)' }}>
                  <ClipboardList size={14} />
                  AI Smart Summary
                </div>
                <p className="text-xs leading-relaxed font-medium" style={{ color: 'var(--g1)' }}>
                  {highlightMedications(summaryText, medications)}
                </p>
              </div>
            );
          })()}

          {/* Interactions Alert Banner - Styled using custom --warn-bg and --warn */}
          {interactionAlerts.length > 0 && (
            <div className="w-full p-4 rounded-2xl border shadow-sm space-y-3" style={{ background: 'var(--warn-bg)', borderColor: 'rgba(133,79,11,0.15)' }}>
              <div className="flex items-center gap-1.5 font-extrabold text-[10px] uppercase tracking-wider" style={{ color: 'var(--warn)' }}>
                <ShieldAlert size={16} />
                ⚠️ Drug Interactions Detected!
              </div>
              <div className="space-y-2">
                {interactionAlerts.map((alert, idx) => (
                  <div key={idx} className="p-3 bg-white/80 rounded-xl border border-[rgba(133,79,11,0.1)]">
                    <p className="font-bold text-xs mb-0.5" style={{ color: 'var(--warn)' }}>{alert.drugs}</p>
                    <p className="text-[11px] leading-relaxed font-medium" style={{ color: 'var(--warn)' }}>{alert.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Medications Table - CSS Grid using 2fr 1fr 1.2fr columns */}
          <div className="space-y-2">
            <p className="text-[9px] font-bold uppercase tracking-widest ml-1" style={{ color: 'var(--muted)' }}>Prescribed Medications</p>
            <div className="overflow-hidden border rounded-2xl bg-white shadow-sm" style={{ borderColor: 'rgba(10, 77, 60, 0.12)' }}>
              {/* Grid Header */}
              <div 
                className="border-b py-2.5 px-4 grid text-[9px] font-bold uppercase tracking-wider items-center"
                style={{ gridTemplateColumns: '2fr 1fr 1.2fr', backgroundColor: 'var(--cream)', borderColor: 'rgba(10, 77, 60, 0.12)', color: 'var(--muted)' }}
              >
                <div>Drug</div>
                <div>Dose</div>
                <div>Schedule</div>
              </div>
              
              {/* Grid Body */}
              <div className="divide-y divide-[rgba(10,77,60,0.06)]">
                {(() => {
                  const medications = result.medications || result.medicines || [];
                  if (medications.length === 0) {
                    return (
                      <div className="py-6 text-center text-xs font-bold" style={{ color: 'var(--muted)' }}>
                        Processing tablets...
                      </div>
                    );
                  }
                  return medications.map((med, index) => {
                     const tMed = translatedData?.medications?.[index] || med;
                     return (
                       <div 
                         key={index} 
                         className="py-3 px-4 grid text-xs hover:bg-[rgba(10,77,60,0.02)] transition-colors items-center"
                         style={{ gridTemplateColumns: '2fr 1fr 1.2fr' }}
                       >
                         {/* Drug Column */}
                         <div className="font-bold flex items-center gap-1.5 min-w-0 pr-2" style={{ color: 'var(--g1)' }}>
                           <Pill size={12} className="shrink-0" style={{ color: 'var(--soft)' }} />
                           <span className="truncate">{tMed.name}{tMed.instruction ? ` - ${tMed.instruction}` : ''}</span>
                         </div>
                         {/* Dose Column */}
                         <div className="font-medium truncate pr-2" style={{ color: 'var(--muted)' }}>
                           {tMed.dosage || tMed.duration || '-'}
                         </div>
                         {/* Schedule Column */}
                         <div className="font-medium truncate" style={{ color: 'var(--muted)' }}>
                           {tMed.frequency || '-'}
                         </div>
                       </div>
                     );
                  });
                })()}
              </div>
            </div>
          </div>

          <button
            onClick={activateReminders}
            className="w-full py-3 text-white rounded-xl font-bold shadow-md hover:opacity-90 transition-all mt-2 text-xs flex items-center justify-center gap-1.5"
            style={{ background: 'var(--g1)' }}
          >
            Activate Auto-Reminders
          </button>

          <button
            onClick={handleTestTrigger}
            disabled={testCountdown !== null}
            className="w-full py-2.5 bg-gray-100 text-gray-500 rounded-xl font-bold hover:bg-gray-200 transition-all mt-1 flex items-center justify-center text-[11px] disabled:opacity-70"
          >
            {testCountdown !== null ? `Triggering in ${testCountdown}s...` : '🧪 Test Instant Trigger (5s)'}
          </button>

          <button
            onClick={reset}
            className="w-full py-3 border rounded-xl font-bold transition-all mt-2 text-xs flex items-center justify-center gap-1.5 animate-card"
            style={{ borderColor: 'rgba(10, 77, 60, 0.2)', color: 'var(--g1)' }}
          >
            <Upload size={16} />
            Scan Another
          </button>
        </div>
      )}
    </>
  );

  if (isInline) {
    return (
      <div className={`w-full flex flex-col flex-1 overflow-y-auto max-h-full ${selectedLanguage === 'Arabic' ? 'rtl' : ''}`}>
        <div className="px-6 py-6 text-white shrink-0 flex flex-col justify-center" style={{ background: 'var(--g1)' }}>
          <h3 className="text-xl font-bold font-display">Scan prescription</h3>
          <p className="text-xs text-white/70 mt-1 font-body">Upload a photo of your doctor's note</p>
        </div>
        
        {/* Language selector chips block */}
        <div className="px-6 py-4 border-b bg-white select-none shrink-0" style={{ borderColor: 'rgba(10, 77, 60, 0.08)' }}>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
            <Globe size={14} style={{ color: 'var(--g3)' }} /> 🌐 Display Language
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Arabic'].map(lang => {
              const isActive = selectedLanguage === lang;
              return (
                <button
                  key={lang}
                  onClick={() => handleLanguageChange({ target: { value: lang } })}
                  disabled={isFullTranslating}
                  className="py-1.5 px-3 rounded-full text-xs font-bold transition-all border"
                  style={{
                    backgroundColor: isActive ? 'var(--g1)' : 'var(--cream)',
                    color: isActive ? 'white' : 'var(--muted)',
                    borderColor: isActive ? 'var(--g1)' : 'rgba(10, 77, 60, 0.12)'
                  }}
                >
                  {lang}
                </button>
              );
            })}
            {isFullTranslating && (
              <span className="text-[10px] animate-pulse self-center ml-2" style={{ color: 'var(--muted)' }}>Translating...</span>
            )}
          </div>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          {renderMain()}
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
            className={`w-full max-w-lg bg-brand-cream rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/20 flex flex-col max-h-[90vh] ${selectedLanguage === 'Arabic' ? 'rtl' : ''}`}
          >
            {/* Header */}
            <div className="px-8 py-6 flex justify-between items-center text-white shrink-0" style={{ background: 'var(--g1)' }}>
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl">
                  <Camera size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold font-display tracking-tight">Scan prescription</h3>
                  <p className="text-xs text-white/70 mt-0.5 font-body">Upload a photo of your doctor's note</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Language selector chips block in modal */}
            <div className="px-8 py-4 border-b bg-white select-none shrink-0" style={{ borderColor: 'rgba(10, 77, 60, 0.08)' }}>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
                <Globe size={14} style={{ color: 'var(--g3)' }} /> 🌐 Display Language
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Arabic'].map(lang => {
                  const isActive = selectedLanguage === lang;
                  return (
                    <button
                      key={lang}
                      onClick={() => handleLanguageChange({ target: { value: lang } })}
                      disabled={isFullTranslating}
                      className="py-1.5 px-3 rounded-full text-xs font-bold transition-all border"
                      style={{
                        backgroundColor: isActive ? 'var(--g1)' : 'var(--cream)',
                        color: isActive ? 'white' : 'var(--muted)',
                        borderColor: isActive ? 'var(--g1)' : 'rgba(10, 77, 60, 0.12)'
                      }}
                    >
                      {lang}
                    </button>
                  );
                })}
                {isFullTranslating && (
                  <span className="text-[10px] animate-pulse self-center ml-2" style={{ color: 'var(--muted)' }}>Translating...</span>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="p-8 flex-1 overflow-y-auto custom-scrollbar">
              {renderMain()}
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Fallback Toast Notification */}
      {showToastNotification && (
        <motion.div
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 100 }}
          className="fixed top-6 right-6 z-[200] bg-red-500 text-white px-6 py-4 rounded-xl shadow-2xl font-bold flex items-center gap-3 border border-red-400"
        >
          {toastMessage}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PrescriptionModal;
