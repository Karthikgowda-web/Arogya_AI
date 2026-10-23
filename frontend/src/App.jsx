import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, AlertCircle, Search, X, Loader2, Clock, Globe, ChevronDown, LogOut } from 'lucide-react';
import { IconHome, IconCamera, IconFileDescription, IconPill, IconUser, IconMicrophone } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import api from './api';
import Home from './components/Home';
import MedicationReminderCard from './components/MedicationReminderCard';
import ScanUploadZone from './components/ScanUploadZone';
import PrescriptionResultCard from './components/PrescriptionResultCard';
import HealthTimelineItem from './components/HealthTimelineItem';
import LiveClock from './components/LiveClock';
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

// Bottom Navigation Component
const BottomNav = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'home', icon: IconHome, label: 'Home' },
    { id: 'scan', icon: IconCamera, label: 'Scan' },
    { id: 'history', icon: IconFileDescription, label: 'History' },
    { id: 'meds', icon: IconPill, label: 'Meds' },
    { id: 'voice', icon: IconMicrophone, label: 'Voice' },
    { id: 'profile', icon: IconUser, label: 'Profile' }
  ];

  return (
    <div className="absolute bottom-0 left-0 right-0 w-full bg-white border-t border-[#E2EDE7] flex py-2 pb-[14px] justify-around items-center z-50 select-none">
      {tabs.map(tab => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex flex-col items-center justify-center gap-[3px] min-h-[44px] cursor-pointer ${isActive ? 'text-[#063D28]' : 'text-[#B0BAC5]'}`}
          >
            <Icon size={21} stroke={isActive ? 2.5 : 2} />
            <span className="text-[9px] font-medium leading-none">{tab.label}</span>
            {isActive && <div className="w-1 h-1 bg-[#1D9E75] rounded-full mt-0.5"></div>}
          </button>
        );
      })}
    </div>
  );
};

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
  const [activeTab, setActiveTab] = useState('home');
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isDrugModalOpen, setIsDrugModalOpen] = useState(false);
  const [activeReminderMed, setActiveReminderMed] = useState(null);

  // ── Auth State ──────────────────────────────────────────
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authUser, setAuthUser] = useState(null);

  const { activeProfileContext, switchActiveProfile } = useAppContext();
  const currentProfile = activeProfileContext || authUser;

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
        reminderId: id,
        userId: 'default_user'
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
      await api.post('/reminders/bulk-schedule', {
        prescriptionDate: new Date().toISOString().split('T')[0],
        medications: scanResult.medications
      });

      // Successfully scheduled. Redirect home and refresh the explicit schedule timeline.
      setScanResult(null);
      setActiveTab('home');
      await fetchTodaySchedule();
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

  // Render Scan & Result View (Screen 2 & 3)
  const renderScan = () => (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="p-4 space-y-6 pb-8"
    >
      <div className="flex justify-between items-center mt-2">
        <div>
          <h1 className="text-2xl font-bold text-[var(--c-text-primary)]">Scan Prescription</h1>
          <p className="text-[var(--c-text-muted)] text-sm">Upload a photo to decode medications</p>
        </div>
      </div>

      {/* ── Allergy Match Warning ── */}
      {allergyMatchWarning && (
        <div className="bg-red-50 text-red-600 border border-red-200 p-3.5 rounded-xl flex gap-2 font-medium animate-bounce items-start">
          <span className="text-lg shrink-0">⚠️</span>
          <div>
            <div className="font-bold text-[13px]">WARNING: Prescription matches your known allergy!</div>
            <div className="text-[12px] font-normal mt-0.5 text-red-500">
              <strong>{allergyMatchWarning}</strong> may conflict with your recorded allergy: <em>{userAllergies}</em>
            </div>
          </div>
        </div>
      )}

      {!scanResult ? (
        <>
          <ScanUploadZone 
            isLoading={scanIsLoading} 
            onFileSelect={handleFileSelect} 
          />

          {scanError && (
            <div className="bg-[var(--c-amber-pale)] border border-[var(--c-amber-dark)] text-[var(--c-amber-dark)] p-4 rounded-xl text-sm flex items-start gap-3">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <p>{scanError}</p>
            </div>
          )}
        </>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="space-y-4"
        >
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-lg text-[var(--c-text-primary)]">Decoded Result</h3>
            <button 
              onClick={() => {
                setScanResult(null);
                setScanError(null);
              }}
              className="text-sm font-medium text-[var(--c-primary)]"
            >
              Scan Again
            </button>
          </div>
          <PrescriptionResultCard data={scanResult} />
          
          <div className="pt-4 pb-2">
            <button 
              onClick={handleSchedulePrescription}
              disabled={isScheduling}
              className="w-full h-14 bg-[var(--c-primary)] hover:opacity-80 text-white font-bold text-base rounded-xl shadow-lg transition-all flex justify-center items-center gap-3 disabled:opacity-70 disabled:cursor-wait"
            >
              {isScheduling ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Building your medication schedule slots...</span>
                </>
              ) : (
                <>
                  <Clock size={20} />
                  <span>Schedule This Prescription</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}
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
            user={authUser}
          />
        </div>
      );
      case 'scan': return <div key="scan">{renderScan()}</div>;
      case 'history': return <div key="history"><ActivityHistoryView /></div>;
      case 'ask-arogya': return <div key="ask-arogya" className="p-4"><AskArogyaChat /></div>;
      case 'voice': return <div key="voice"><VoiceAssistantScreen userId={authUser?._id || authUser?.id} /></div>;
      case 'blood-report': return <div key="blood-report"><BloodReportAnalyzer /></div>;
      case 'meds': return <div key="meds"><MedsView /></div>;
      case 'profile': return <div key="profile"><ProfileView /></div>;
      default: return <div key="fallback"><Home /></div>; // Fallback switch handler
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
      <OfflineBanner />
      
      {activeProfileContext && authUser && activeProfileContext._id !== (authUser._id || authUser.id) && (
        <div className="bg-[#063D28] text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 z-50 sticky top-0 shadow-md">
          <span>⚠️ You are managing {activeProfileContext.name}'s health dashboard remotely.</span>
        </div>
      )}
      
      <div className="content-area">
        <AnimatePresence mode="wait">
          {renderActiveTab()}
        </AnimatePresence>

        {/* Global Medical Disclaimer */}
        <div className="medical-disclaimer mt-8 mb-4">
          Arogya AI is for informational purposes only.<br />Always consult a qualified doctor or pharmacist.
        </div>
      </div>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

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
