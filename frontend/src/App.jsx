import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, AlertCircle, Loader2, Clock, FileText, Pill, TestTube2, ScanLine, Edit3, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from './api';
import Home from './components/Home';
import ScanUploadZone from './components/ScanUploadZone';
import PrescriptionResultCard from './components/PrescriptionResultCard';
import SymptomCheckerModal from './components/SymptomCheckerModal';
import AskArogyaChat from './components/AskArogyaChat';
import BloodReportAnalyzer from './components/BloodReportAnalyzer';
import DrugInteractionsModal from './components/DrugInteractionsModal';
import MedicationReminderModal from './components/MedicationReminderModal';
import MedsView from './components/MedsView';
import ActivityHistoryView from './components/ActivityHistoryView';
import ProfileView from './components/ProfileView';
import AuthPage from './components/AuthPage';
import VoiceAssistantScreen from './screens/VoiceAssistantScreen';
import { useAppContext } from './context/AppContext';
import { FloatingDock, BottomSheet, ToastContainer, WaveHeader, Card } from './components/ui/DesignSystem';
import { BottomNav } from './components/shared';
import ComponentGallery from './components/ComponentGallery';
import ScanPrescriptionScreen from './components/ScanPrescriptionScreen';
import { pathToTab, tabToPath } from './utils/routes';

const defaultEnglishLabelsMap = {
  servicesHeader: 'Quick Actions',
  services: {
    scanNoteBtn: 'Scan Prescription',
    symptomCheckerBtn: 'Symptom Checker',
    drugInteractionsBtn: 'Drug Interactions',
    askArogyaBtn: 'Ask Arogya AI',
    vitalsLogBtn: 'Vitals Log'
  }
};

// Language Selector Capsule
const LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
];

const LanguageSelectorCapsule = () => {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  const activeLang = LANGUAGES.find(l => l.code === i18n.language) || LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false); };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-white border border-slate-200 rounded-full px-3 py-1.5 flex items-center gap-1.5 cursor-pointer shadow-sm hover:shadow-md transition-shadow text-sm"
      >
        <Globe size={14} className="text-[var(--primary)]" />
        <span className="font-medium text-[#0F172A]">{activeLang.nativeLabel}</span>
        <ChevronDown size={12} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-36 bg-white border border-slate-100 rounded-xl shadow-xl z-50 overflow-hidden"
          >
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => { i18n.changeLanguage(lang.code); setIsOpen(false); }}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors
                  ${ lang.code === i18n.language
                    ? 'bg-[var(--primary-light)] text-[var(--primary)] font-semibold'
                    : 'text-[#334155] hover:bg-slate-50'
                  }`}
              >
                <span>{lang.nativeLabel}</span>
                {lang.code === i18n.language && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]" />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Offline Banner Component
const OfflineBanner = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="bg-[var(--c-amber-pale)] text-[var(--c-amber-dark)] px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 z-50 sticky top-0">
      <WifiOff size={14} />
      <span>Offline · Some features unavailable</span>
    </div>
  );
};

// Legacy BottomNav removed — using shared BottomNav from ./components/shared

// History View Component
const HistoryView = () => {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Specific record states
  const [activeRecord, setActiveRecord] = useState(null);
  const [recordLoading, setRecordLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) return; // Prevent premature fetch execution

    const fetchHistory = async () => {
      try {
        const response = await api.get('/prescriptions');
        // Handle possible nested data or direct array depending on API format
        const data = response.data.success ? response.data.data : response.data;
        setHistoryData(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to fetch history:", err);
        setError("Could not load your medical history. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const handleExpandRecord = async (id) => {
    setRecordLoading(true);
    try {
      const response = await api.get(`/prescriptions/${id}`);
      const data = response.data.success ? response.data.data : response.data;
      setActiveRecord(data);
    } catch (err) {
      console.error("Failed to fetch record details:", err);
      // Fallback: use existing history item if full fetch fails
      const fallbackItem = historyData.find(item => item._id === id);
      if (fallbackItem) {
        setActiveRecord(fallbackItem);
      }
    } finally {
      setRecordLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="p-4 space-y-6 pb-8"
    >
      <div className="flex justify-between items-center mt-2">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Medical History</h1>
          <p className="text-[var(--text-secondary)] text-sm">Your past scans and prescriptions</p>
        </div>
      </div>

      {error && (
        <div className="bg-[var(--danger-bg)] border border-[var(--danger)] text-[var(--danger)] p-4 rounded-xl text-sm flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="flex gap-4 w-full animate-pulse">
              <div className="flex flex-col items-center min-w-[60px] shrink-0 pt-2">
                <div className="h-6 w-10 bg-[var(--border-color)] rounded mb-2"></div>
                <div className="w-[2px] h-20 bg-[var(--border-color)] rounded-full"></div>
              </div>
              <div className="w-full h-28 bg-[var(--surface)] border border-[var(--border-color)] rounded-xl mt-1"></div>
            </div>
          ))}
        </div>
      ) : historyData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 px-4">
          <div className="w-16 h-16 rounded-full bg-[var(--bg-main)] flex items-center justify-center text-[var(--text-secondary)]">
            <Search size={32} strokeWidth={1.5} />
          </div>
          <p className="text-[var(--text-secondary)] text-sm font-medium leading-relaxed max-w-[240px]">
            No prescriptions scanned yet. Your medical history will appear here.
          </p>
        </div>
      ) : (
        <div className="pt-2">
          {historyData.map((item, index) => {
            const meds = item.medications || item.medicines || [];
            return (
              <HealthTimelineItem 
                key={item._id || index}
                date={item.createdAt || new Date()} 
                doctorName={item.doctorName || item.doctorDetails}
                diagnosis={item.diagnosis}
                medicationCount={meds.length}
                onClick={() => handleExpandRecord(item._id)}
              />
            );
          })}
        </div>
      )}

      {/* Slide-up Sheet for Specific Record Details */}
      <AnimatePresence>
        {(activeRecord || recordLoading) && (
          <motion.div 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute top-0 left-0 right-0 bottom-0 bg-[var(--bg-main)] z-[60] flex flex-col"
          >
            {/* Sheet Header */}
            <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)] bg-[var(--surface)] sticky top-0 z-10">
              <h3 className="font-bold text-lg text-[var(--text-primary)]">Prescription Details</h3>
              <button 
                onClick={() => setActiveRecord(null)}
                className="w-8 h-8 rounded-full bg-[var(--bg-main)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Sheet Content */}
            <div className="p-4 overflow-y-auto flex-1 pb-10">
              {recordLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-[var(--primary)] gap-3 animate-pulse">
                  <Loader2 size={36} className="animate-spin" />
                  <p className="text-sm font-semibold">Loading details...</p>
                </div>
              ) : (
                activeRecord && <PrescriptionResultCard data={activeRecord} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Main App Component
function App() {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTabState] = useState(() => pathToTab(window.location.pathname));
  const [parentTab, setParentTab] = useState('home');
  const contentRef = useRef(null);

  const PRIMARY_TABS = ['home', 'scan', 'ask-arogya', 'history', 'profile'];

  const setActiveTab = (nextTab) => {
    const normalized = nextTab === 'chat' ? 'ask-arogya' : nextTab;
    setIsDrugModalOpen(false);

    if (normalized === 'interactions') {
      setParentTab(PRIMARY_TABS.includes(activeTab) ? activeTab : 'home');
      setIsDrugModalOpen(true);
      return;
    }

    if (normalized === activeTab) {
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (PRIMARY_TABS.includes(normalized)) {
      setParentTab(normalized);
    } else if (PRIMARY_TABS.includes(activeTab)) {
      setParentTab(activeTab);
    }

    const targetPath = tabToPath(normalized);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setActiveTabState(normalized);
  };

  useEffect(() => {
    const onPopState = () => setActiveTabState(pathToTab(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isDrugModalOpen, setIsDrugModalOpen] = useState(false);
  const [activeReminderMed, setActiveReminderMed] = useState(null);
  const [isScanSheetOpen, setIsScanSheetOpen] = useState(false);
  const [scanModeLabel, setScanModeLabel] = useState('Prescription');

  // ── Auth State ──────────────────────────────────────────
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authUser, setAuthUser] = useState(null);

  const {
    activeProfileContext,
    toasts,
    dismissToast,
    showToast,
    triggerRefresh
  } = useAppContext();

  // ── Allergy state: read from localStorage, kept in sync by ProfileView ──
  const [userAllergies, setUserAllergies] = useState(() => localStorage.getItem('aarogya_allergies') || '');

  // Listen for ProfileView saving updated allergies to localStorage
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'aarogya_allergies') setUserAllergies(e.newValue || '');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Rehydrate auth session from localStorage on app launch
  useEffect(() => {
    const token = localStorage.getItem('aarogya_token');
    const storedUser = localStorage.getItem('aarogya_user');
    if (token && storedUser) {
      try {
        setAuthUser(JSON.parse(storedUser));
        setIsAuthenticated(true);
        // Interceptor handles headers now
      } catch {
        // Corrupted storage — force re-login
        localStorage.removeItem('aarogya_token');
        localStorage.removeItem('aarogya_user');
      }
    }
  }, []);

  const handleAuthSuccess = (user, token) => {
    setAuthUser(user);
    setIsAuthenticated(true);
    // Interceptor handles headers now
  };

  const handleLogout = () => {
    localStorage.removeItem('aarogya_token');
    localStorage.removeItem('aarogya_user');
    // Interceptor handles headers now
    setAuthUser(null);
    setIsAuthenticated(false);
    setActiveTab('home');
  };
  // ────────────────────────────────────────────────────────


  // Scan state
  const [scanIsLoading, setScanIsLoading] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [isScheduling, setIsScheduling] = useState(false);
  const [isEditingExtracted, setIsEditingExtracted] = useState(false);

  // Dynamic Meds State
  const [medications, setMedications] = useState([]);

  const fetchTodaySchedule = async () => {
    try {
      const isDependent = activeProfileContext && authUser && activeProfileContext._id !== (authUser._id || authUser.id);
      const dependentQuery = isDependent ? `?dependentId=${activeProfileContext._id}` : '';
      const response = await api.get(`/reminders/today${dependentQuery}`);
      const data = response.data.success ? response.data.data : [];
      
      // The backend route already sorts them chronologically and formats to our structure.
      setMedications(data);
    } catch (err) {
      console.error("Failed to fetch today's explicit schedule:", err);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) return; // Prevent premature fetch execution
    
    if (isAuthenticated) {
      fetchTodaySchedule();
    }
  }, [activeProfileContext, authUser, isAuthenticated]);

  const handleMarkTaken = async (id) => {
    // Optimistically update the local UI immediately for responsiveness
    setMedications(meds => meds.map(med =>
      med.id === id ? { ...med, status: 'taken' } : med
    ));
    // Persist to backend — this also writes a real-time history log entry
    try {
      await api.post('/reminders/check', {
        reminderId: id
      });
    } catch (err) {
      console.error('Failed to persist check-off to backend:', err);
    }
  };

  useEffect(() => {
    // PWA Install Prompt Logic
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Show prompt after 30 seconds on first visit
      const timer = setTimeout(() => {
        const hasPrompted = localStorage.getItem('arogya_install_prompted');
        if (!hasPrompted) {
          setShowInstallPrompt(true);
          localStorage.setItem('arogya_install_prompted', 'true');
        }
      }, 30000);
      return () => clearTimeout(timer);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    setShowInstallPrompt(false);
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User response to the install prompt: ${outcome}`);
      setDeferredPrompt(null);
    }
  };

  const handleFileSelect = async (file) => {
    if (!file) return;

    setScanIsLoading(true);
    setScanError(null);
    setScanResult(null);

    console.log('[Prescription Scanner] Initiating prescription upload:', {
      fileName: file.name,
      fileSize: `${(file.size / 1024).toFixed(1)} KB`,
      fileType: file.type,
      language: i18n.language || 'en'
    });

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
      const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
      
      const response = await api.post('/ocr', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      
      console.log('[Prescription Scanner] Server response received successfully:', response.data);
      const data = response.data.success ? response.data.data : response.data;
      setScanResult(data);
    } catch (error) {
      console.error('[Prescription Scanner] Detailed error caught during scan:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });

      const serverMsg = error.response?.data?.error || 
                        error.response?.data?.message || 
                        error.response?.data?.details;

      let displayMessage = "Scan failed. Please ensure the image is clear and well-lit.";
      if (error.response?.status === 401) {
        displayMessage = "Session expired. Please sign in again to scan prescriptions.";
      } else if (error.response?.status === 413) {
        displayMessage = "Image is too large. Please select a prescription under 10MB.";
      } else if (serverMsg) {
        displayMessage = `Scan failed: ${serverMsg}`;
      } else if (error.message) {
        displayMessage = `Scan failed: ${error.message}`;
      }

      setScanError(displayMessage);
    } finally {
      setScanIsLoading(false);
    }
  };

  const handleSchedulePrescription = async () => {
    if (!scanResult || !scanResult.medications || scanResult.medications.length === 0) return;
    
    setIsScheduling(true);
    try {
      const userId = authUser?._id || authUser?.id;
      const isDependent = activeProfileContext && userId && activeProfileContext._id !== userId;

      await api.post('/reminders/bulk-schedule', {
        prescriptionDate: new Date().toISOString().split('T')[0],
        medications: scanResult.medications,
        ...(isDependent ? { dependentId: activeProfileContext._id } : {})
      });

      // Successfully scheduled. Redirect home and refresh the explicit schedule timeline.
      setScanResult(null);
      setActiveTab('home');
      await fetchTodaySchedule();
      triggerRefresh();
      showToast('Medication schedule created!', 'success');
    } catch (error) {
      console.error("Failed to schedule prescription:", error);
      setScanError("Failed to schedule this prescription. Please try again.");
    } finally {
      setIsScheduling(false);
    }
  };


  // ── Allergy match helper ────────────────────────────────
  const allergyMatchWarning = (() => {
    if (!scanResult || !userAllergies.trim()) return null;
    const allergyTokens = userAllergies.split(/[,;]+/).map(a => a.trim().toLowerCase()).filter(Boolean);
    const meds = [...(scanResult.medications || []), ...(scanResult.medicines || [])];
    const matched = meds.find(med =>
      allergyTokens.some(token => med.name?.toLowerCase().includes(token))
    );
    return matched ? matched.name : null;
  })();

  const handleUpdateExtractedMed = (idx, field, value) => {
    setScanResult(prev => {
      if (!prev) return prev;
      const listKey = prev.medications && prev.medications.length > 0 ? 'medications' : 'medicines';
      const nextList = [...(prev[listKey] || [])];
      nextList[idx] = { ...nextList[idx], [field]: value };
      return { ...prev, [listKey]: nextList, medications: nextList };
    });
  };

  // Render Scan & Result View (Screen 3)
  const renderScan = () => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-full bg-[var(--bg)] pb-8"
    >
      <WaveHeader title={`Scan ${scanModeLabel}`} onBack={() => setActiveTab('home')} />

      <div className="px-4 -mt-3 space-y-4">
        {/* Allergy Match Warning */}
        {allergyMatchWarning && (
          <div className="bg-[#FDECEC] text-[#E5484D] border border-[#E5484D]/30 p-3.5 rounded-2xl flex gap-2 font-medium items-start">
            <span className="text-lg shrink-0">⚠️</span>
            <div>
              <div className="font-bold text-xs">WARNING: Prescription matches your known allergy!</div>
              <div className="text-[11px] mt-0.5">
                <strong>{allergyMatchWarning}</strong> may conflict with your recorded allergy: <em>{userAllergies}</em>
              </div>
            </div>
          </div>
        )}

        {!scanResult ? (
          <>
            {/* Scanner Viewfinder Frame matching Reference */}
            <div className="relative rounded-[24px] bg-[#12261C] p-6 flex flex-col items-center justify-center min-h-[210px] overflow-hidden shadow-md">
              <div className="relative w-52 h-36 flex flex-col items-center justify-center text-center">
                {/* Green Corner Brackets */}
                <span className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-[#1FA463] rounded-tl-lg" />
                <span className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-[#1FA463] rounded-tr-lg" />
                <span className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-[#1FA463] rounded-bl-lg" />
                <span className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-[#1FA463] rounded-br-lg" />
                <ScanLine className="text-[#34D399] w-8 h-8 mb-2" />
                <p className="text-white/90 text-xs font-medium px-3">
                  Align the prescription within the frame
                </p>
              </div>
            </div>

            <ScanUploadZone
              isLoading={scanIsLoading}
              onFileSelect={handleFileSelect}
            />

            {scanError && (
              <div className="bg-[#FFF3DC] border border-[#F59E0B]/40 text-[#92400E] p-4 rounded-2xl text-xs font-medium flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <p>{scanError}</p>
              </div>
            )}
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex justify-between items-center px-1">
              <h3 className="font-display font-bold text-base text-[var(--ink)]">Extracted Medicines</h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditingExtracted(v => !v)}
                  className="text-xs font-bold text-[#1FA463] inline-flex items-center gap-1 cursor-pointer"
                >
                  {isEditingExtracted ? <><Check size={13} /> Done</> : <><Edit3 size={13} /> Edit →</>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScanResult(null);
                    setScanError(null);
                    setIsEditingExtracted(false);
                  }}
                  className="text-xs font-semibold text-[var(--muted)] cursor-pointer"
                >
                  Scan Again
                </button>
              </div>
            </div>

            {isEditingExtracted ? (
              <Card className="p-4 space-y-3">
                {(scanResult.medications || scanResult.medicines || []).map((med, idx) => (
                  <div key={idx} className="p-3 rounded-2xl bg-[var(--bg)] border border-[var(--border)] space-y-2">
                    <input
                      type="text"
                      value={med.name || ''}
                      onChange={e => handleUpdateExtractedMed(idx, 'name', e.target.value)}
                      placeholder="Medicine name"
                      className="w-full text-xs font-bold bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--ink)]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={med.dosage || ''}
                        onChange={e => handleUpdateExtractedMed(idx, 'dosage', e.target.value)}
                        placeholder="Dosage (e.g. 500mg)"
                        className="text-xs bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--ink)]"
                      />
                      <input
                        type="text"
                        value={med.frequency || ''}
                        onChange={e => handleUpdateExtractedMed(idx, 'frequency', e.target.value)}
                        placeholder="Frequency (e.g. 1-0-1)"
                        className="text-xs bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--ink)]"
                      />
                    </div>
                  </div>
                ))}
              </Card>
            ) : (
              <PrescriptionResultCard data={scanResult} />
            )}

            <button
              type="button"
              onClick={handleSchedulePrescription}
              disabled={isScheduling}
              className="w-full btn-primary text-sm gap-2 disabled:opacity-70"
            >
              {isScheduling ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  <span>Saving to History &amp; Schedule...</span>
                </>
              ) : (
                <>
                  <Clock size={18} />
                  <span>Save to History &amp; Schedule</span>
                </>
              )}
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );

  // Safe tab render routing
  const renderActiveTab = () => {
    switch (activeTab) {
      case 'home': return (
        <div key="home">
          <Home 
            setActiveTab={setActiveTab} 
            onOpenSymptomChecker={() => setIsVoiceModalOpen(true)}
            onOpenDrugInteractions={() => setIsDrugModalOpen(true)}
            onOpenScanSheet={() => setIsScanSheetOpen(true)}
            user={authUser}
          />
        </div>
      );
      case 'scan': return (
        <div key="scan">
          <ScanPrescriptionScreen
            onBack={() => setActiveTab('home')}
            onSaved={(dest) => setActiveTab(dest || 'home')}
            authUser={authUser}
            userAllergies={userAllergies}
          />
        </div>
      );
      case 'history': return <div key="history"><ActivityHistoryView onOpenScanSheet={() => setIsScanSheetOpen(true)} /></div>;
      case 'ask-arogya': return <div key="ask-arogya"><AskArogyaChat onBack={() => setActiveTab('home')} /></div>;
      case 'voice': return <div key="voice"><VoiceAssistantScreen userId={authUser?._id || authUser?.id} onBack={() => setActiveTab('home')} /></div>;
      case 'blood-report': return <div key="blood-report"><BloodReportAnalyzer onBack={() => setActiveTab('home')} /></div>;
      case 'meds': return <div key="meds"><MedsView onBack={() => setActiveTab('home')} onOpenScanSheet={() => setIsScanSheetOpen(true)} /></div>;
      case 'profile': return <div key="profile"><ProfileView /></div>;
      case 'gallery': return <div key="gallery"><ComponentGallery onBack={() => setActiveTab('home')} /></div>;
      default: return <div key="fallback"><Home setActiveTab={setActiveTab} onOpenDrugInteractions={() => setIsDrugModalOpen(true)} onOpenScanSheet={() => setIsScanSheetOpen(true)} user={authUser} /></div>;
    }
  };

  // ── Auth Gate: show AuthPage when not authenticated ────
  const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
  if (!token || !isAuthenticated) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="auth"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <AuthPage onAuthSuccess={handleAuthSuccess} />
        </motion.div>
      </AnimatePresence>
    );
  }
  // ────────────────────────────────────────────────────────

  return (
    <div className="app-container">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <OfflineBanner />
      
      {activeProfileContext && authUser && activeProfileContext._id !== (authUser._id || authUser.id) && (
        <div className="bg-[#0d3b33] text-[#7fe0b8] px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 z-50 sticky top-0 shadow-md">
          <span>Managing {activeProfileContext.name}'s health profile</span>
        </div>
      )}
      
      <div ref={contentRef} className="content-area">
        <AnimatePresence mode="wait">
          {renderActiveTab()}
        </AnimatePresence>

        {/* Global Medical Disclaimer (hidden on full-height chat/scan views) */}
        {activeTab !== 'ask-arogya' && activeTab !== 'scan' && (
          <div className="medical-disclaimer mt-6 mb-4">
            Arogya AI is for informational purposes only.<br />Always consult a qualified doctor or pharmacist.
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto z-50">
        <BottomNav
          activeTab={
            isDrugModalOpen
              ? (parentTab === 'ask-arogya' ? 'chat' : parentTab)
              : activeTab === 'ask-arogya'
                ? 'chat'
                : PRIMARY_TABS.includes(activeTab)
                  ? activeTab
                  : (parentTab === 'ask-arogya' ? 'chat' : parentTab)
          }
          onSelectTab={(tabId) => setActiveTab(tabId === 'chat' ? 'ask-arogya' : tabId)}
        />
      </div>

      {/* Scan Options Bottom Sheet */}
      <BottomSheet
        isOpen={isScanSheetOpen}
        onClose={() => setIsScanSheetOpen(false)}
        title="Scan Health Document"
        subtitle="Choose what you want Aarogya AI to analyze"
      >
        <div className="space-y-2.5">
          {[
            {
              title: 'Prescription',
              desc: 'Decode doctor prescriptions & schedule doses',
              icon: FileText,
              tint: 'bg-[var(--c-primary-pale)] text-[var(--deep-green-mid)] dark:text-[var(--mint)]',
              action: () => {
                setScanModeLabel('Prescription');
                setScanResult(null);
                setScanError(null);
                setIsScanSheetOpen(false);
                setActiveTab('scan');
              }
            },
            {
              title: 'Medicine strip',
              desc: 'Identify tablets, dosage & active ingredients',
              icon: Pill,
              tint: 'bg-[var(--c-amber-pale)] text-[var(--c-amber-dark)]',
              action: () => {
                setScanModeLabel('Medicine Strip');
                setScanResult(null);
                setScanError(null);
                setIsScanSheetOpen(false);
                setActiveTab('scan');
              }
            },
            {
              title: 'Lab report',
              desc: 'Analyze blood tests & biomarker ranges',
              icon: TestTube2,
              tint: 'bg-[var(--sky)]/12 text-[var(--sky)]',
              action: () => {
                setIsScanSheetOpen(false);
                setActiveTab('blood-report');
              }
            }
          ].map(({ title, desc, icon: Icon, tint, action }) => (
            <button
              key={title}
              type="button"
              onClick={action}
              className="w-full text-left p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--deep-green-mid)] flex items-center gap-3.5 transition-colors cursor-pointer"
            >
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${tint}`}>
                <Icon size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm font-bold text-[var(--ink)]">{title}</div>
                <div className="text-xs text-[var(--muted)] mt-0.5">{desc}</div>
              </div>
            </button>
          ))}
        </div>
      </BottomSheet>

      <SymptomCheckerModal 
        isOpen={isVoiceModalOpen} 
        onClose={() => setIsVoiceModalOpen(false)} 
      />

      <DrugInteractionsModal
        isOpen={isDrugModalOpen}
        onClose={() => setIsDrugModalOpen(false)}
        medications={medications}
      />

      <MedicationReminderModal
        isOpen={!!activeReminderMed}
        onClose={() => setActiveReminderMed(null)}
        activeMedication={activeReminderMed}
      />

      {/* PWA Install Bottom Sheet Placeholder */}
      <AnimatePresence>
        {showInstallPrompt && (
          <motion.div 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            className="absolute bottom-0 left-0 right-0 bg-[var(--surface)] p-6 rounded-t-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-[100]"
            style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}
          >
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">Add to Home Screen</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">Install Arogya AI for quick access and offline features.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowInstallPrompt(false)} className="flex-1 btn-secondary">Maybe Later</button>
              <button onClick={handleInstallClick} className="flex-1 btn-primary">Install</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
