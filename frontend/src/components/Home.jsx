import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  IconHeartRateMonitor, 
  IconWorld, 
  IconChevronRight, 
  IconScan, 
  IconArrowRight, 
  IconMessageChatbot, 
  IconAlertTriangle, 
  IconStethoscope, 
  IconTestPipe,
  IconBell,
  IconUserCircle,
  IconLanguage,
  IconChevronDown
} from '@tabler/icons-react';
import { ShieldCheck } from 'lucide-react';
import api from '../api';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../context/AppContext';
import AbhaCardModal from './AbhaCardModal';

const HealthScoreRing = ({ score = 78 }) => {
  const { t } = useTranslation();
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    let current = 0;
    const interval = setInterval(() => {
      if (current < score) {
        current += 1;
        setAnimatedScore(current);
      } else {
        clearInterval(interval);
      }
    }, 20);
    return () => clearInterval(interval);
  }, [score]);

  const circumference = 2 * Math.PI * 29; // r=29, circum = 182.2
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  return (
    <div className="w-[72px] h-[72px] relative shrink-0">
      <svg className="absolute top-0 left-0 w-full h-full transform -rotate-90" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r="29" fill="none" stroke="#0F6E56" strokeWidth="6" />
        <motion.circle
          cx="36"
          cy="36"
          r="29"
          fill="none"
          stroke="#1D9E75"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-white text-[20px] font-semibold leading-none">{animatedScore}</span>
        <span className="text-[#5DCAA5] text-[8px] font-medium mt-[2px] tracking-[0.5px] uppercase">{t('dashboard.health_score')}</span>
      </div>
    </div>
  );
};

export default function Home({ setActiveTab, onOpenSymptomChecker, onOpenDrugInteractions, user }) {
  const { t, i18n } = useTranslation();
  const { activeProfileContext, switchActiveProfile } = useAppContext();
  const currentProfile = activeProfileContext || user;
  const [medications, setMedications] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Real-time trackable fallbacks for premium demonstration when DB reminders is empty
  const [fallbackMeds, setFallbackMeds] = useState([
    { id: 1, name: 'Metformin 500mg', time: '8 AM', dosage: 'After breakfast', status: 'taken' },
    { id: 2, name: 'Glimepiride 1mg', time: '1 PM', dosage: 'Before lunch', status: 'pending' },
    { id: 3, name: 'Vitamin D3 60K IU', time: 'Sun', dosage: 'Weekly dose', status: 'scheduled' }
  ]);

  const [isHomeLangMenuOpen, setIsHomeLangMenuOpen] = useState(false);
  const langMenuRef = useRef(null);

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const [isDependentMenuOpen, setIsDependentMenuOpen] = useState(false);
  const dependentMenuRef = useRef(null);

  const [isAddDependentModalOpen, setIsAddDependentModalOpen] = useState(false);
  const [newDependentForm, setNewDependentForm] = useState({ name: '', relation: '', bloodGroup: '', allergies: '' });
  const [isAddingDependent, setIsAddingDependent] = useState(false);
  const [isAbhaModalOpen, setIsAbhaModalOpen] = useState(false);

  const handleAddDependentSubmit = async (e) => {
    e.preventDefault();
    setIsAddingDependent(true);
    try {
      const token = localStorage.getItem('aarogya_token');
      const response = await api.post('/user/dependents', {
        userId: user?._id || user?.id,
        ...newDependentForm
      });
      if (response.data.success) {
        if (user) {
          user.dependents = response.data.dependents;
          localStorage.setItem('aarogya_user', JSON.stringify(user));
        }
        setIsAddDependentModalOpen(false);
        setNewDependentForm({ name: '', relation: '', bloodGroup: '', allergies: '' });
      }
    } catch (err) {
      console.error("Server Rejected Sub-Document Registry:", err.response?.data || err.message);
      alert('Failed to add dependent. Check network logs.');
    } finally {
      setIsAddingDependent(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setIsHomeLangMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
      if (dependentMenuRef.current && !dependentMenuRef.current.contains(e.target)) {
        setIsDependentMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchTodaySchedule = async () => {
    try {
      const response = await api.get('/reminders/today');
      const data = response.data.success ? response.data.data : [];
      setMedications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch today's schedule:", err);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) return; // Prevent premature fetch execution
    fetchTodaySchedule();
  }, [user]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const formattedDateStr = currentTime.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }); // e.g. "22 May 2026"
  
  const formattedTimeStr = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }); // e.g. "11:06 PM"

  // Dynamic greeting based on current hour
  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour >= 5 && hour < 12) return 'dashboard.good_morning';
    if (hour >= 12 && hour < 17) return 'dashboard.good_afternoon';
    return 'dashboard.good_evening';
  };

  const languageConfig = {
    en: { name: 'English', next: 'kn' },
    kn: { name: 'ಕನ್ನಡ', next: 'hi' },
    hi: { name: 'हिंदी', next: 'en' }
  };

  const handleLanguageCycle = () => {
    const current = i18n.language || 'en';
    const nextLang = languageConfig[current]?.next || 'en';
    i18n.changeLanguage(nextLang);
  };

  // Safe navigate mapping handler to support router links over state-based tab routing
  const navigate = (path) => {
    if (!setActiveTab) return;
    const tabMap = {
      '/home': 'home',
      '/scan': 'scan',
      '/history': 'history',
      '/meds': 'meds',
      '/profile': 'profile',
      '/chat': 'ask-arogya',
      '/ask-arogya': 'ask-arogya',
      '/interactions': 'interactions',
      '/symptoms': 'symptoms',
      '/reports': 'blood-report'
    };
    const targetTab = tabMap[path] || 'home';
    
    // Wire premium checker models directly if path directs to checker services
    if (targetTab === 'symptoms' && onOpenSymptomChecker) {
      onOpenSymptomChecker();
    } else if (targetTab === 'interactions' && onOpenDrugInteractions) {
      onOpenDrugInteractions();
    } else {
      setActiveTab(targetTab);
    }
  };

  // Sync Status Update in MongoDB database via Axios PATCH request
  const handleStatusUpdate = async (medicationId, currentStatus) => {
    const statusLower = String(currentStatus).toLowerCase();
    if (statusLower === 'pending') {
      // Optimistically update frontend UI instantly for premium feedback loops
      setMedications(prev => prev.map(med => med.id === medicationId ? { ...med, status: 'taken' } : med));
      
      // Update fallback local state if operating on demo mocks
      if (typeof medicationId === 'number' || String(medicationId).length < 5) {
        setFallbackMeds(prev => prev.map(med => med.id === medicationId ? { ...med, status: 'taken' } : med));
        return;
      }

      try {
        const response = await api.patch(`/reminders/${medicationId}/status`, {
          status: 'Taken'
        });
        if (response.status === 200) {
          await fetchTodaySchedule(); // Refresh database array instantly on completion
        }
      } catch (error) {
        console.error("Failed to sync status update to backend:", error);
      }
    }
  };

  const displayMeds = medications.length > 0 ? medications : fallbackMeds;

  const currentLangName = languageConfig[i18n.language]?.name || 'English';

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pb-20 bg-[#F7FAF8] min-h-screen relative"
    >
      {/* Header zone */}
      <div className="bg-[#063D28] px-4 pt-[14px] pb-[36px] text-white">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-[9px]">
            <div className="w-[34px] h-[34px] bg-[#0F6E56] border border-[#1D9E75] rounded-[10px] flex items-center justify-center">
              <IconHeartRateMonitor className="text-[#5DCAA5] w-[18px] h-[18px]" stroke={2} />
            </div>
            <div>
              <div className="text-[#9FE1CB] text-[10px] tracking-[1px] font-medium uppercase">AROGYA AI</div>
              <div className="text-white text-[15px] font-semibold leading-none">Health companion</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative" ref={notifRef}>
              <div 
                onClick={() => setIsNotifOpen(!isNotifOpen)} 
                className="cursor-pointer p-1 rounded-full hover:bg-white/10 transition-colors duration-150 relative"
              >
                <IconBell className="w-6 h-6 text-white/90" stroke={2}/>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#063D28]" />
              </div>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-[#E2EDE7] p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-2">
                    <h4 className="font-bold text-[#063D28] text-[15px] text-left">Notifications</h4>
                    <span className="text-[11px] bg-red-50 text-red-500 font-semibold px-2 py-0.5 rounded-full">New Alert</span>
                  </div>
                  
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    <div className="p-2.5 bg-red-50/50 rounded-xl border border-red-100 flex flex-col gap-0.5 text-left">
                      <span className="text-[12px] font-bold text-red-600">⚠️ Critical Allergy Alert</span>
                      <p className="text-[11px] text-gray-600">OCR Scan found conflict with your known Penicillin allergy.</p>
                    </div>
                    <div className="p-2.5 hover:bg-gray-50 rounded-xl flex flex-col gap-0.5 transition-colors text-left">
                      <span className="text-[12px] font-semibold text-gray-800">💊 Medication Reminder</span>
                      <p className="text-[11px] text-gray-500">Glimepiride is due in 2 hours. Take with food.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div 
              onClick={() => setActiveTab('profile')} 
              className="cursor-pointer p-1 rounded-full hover:bg-white/10 transition-colors duration-150"
              title="Go to Profile"
            >
              <IconUserCircle className="w-6 h-6 text-white/90" stroke={2}/>
            </div>
          </div>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[#5DCAA5] text-[11px] font-medium tracking-wide mb-[3px] uppercase">{t(getGreeting())}</div>
            <div className="text-white text-[24px] font-semibold leading-[1.1]">
              {currentProfile?.name ?? <span className="opacity-40 text-[18px]">Loading...</span>}
            </div>
            
            {/* Caregiver Mode Dropdown */}
            <div className="relative mt-2 mb-1" ref={dependentMenuRef}>
              <div 
                onClick={() => setIsDependentMenuOpen(!isDependentMenuOpen)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full cursor-pointer transition-colors"
              >
                <span className="text-[12px] text-white font-medium">
                  Managing for: {(!activeProfileContext || activeProfileContext._id === (user?._id || user?.id)) ? 'Myself' : currentProfile?.name}
                </span>
                <IconChevronDown className={`w-3.5 h-3.5 text-white transition-transform ${isDependentMenuOpen ? 'rotate-180' : ''}`} />
              </div>
              
              {isDependentMenuOpen && (
                <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 px-2 pt-1">Select Profile</div>
                  <button 
                    onClick={() => { switchActiveProfile(user); setIsDependentMenuOpen(false); }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${(!activeProfileContext || activeProfileContext._id === (user?._id || user?.id)) ? 'bg-emerald-50 text-[#063D28]' : 'text-gray-700 hover:bg-gray-50'}`}
                  >
                    Myself ({user?.name})
                  </button>
                  {user?.dependents?.map(dep => (
                    <button 
                      key={dep._id}
                      onClick={() => { switchActiveProfile(dep); setIsDependentMenuOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-[13px] font-medium transition-colors mt-1 ${activeProfileContext?._id === dep._id ? 'bg-emerald-50 text-[#063D28]' : 'text-gray-700 hover:bg-gray-50'}`}
                    >
                      {dep.relation} · {dep.name}
                    </button>
                  ))}
                  <div className="border-t border-gray-100 mt-2 pt-2">
                    <button 
                      onClick={() => { setIsDependentMenuOpen(false); setIsAddDependentModalOpen(true); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-[13px] font-medium text-[#1D9E75] hover:bg-emerald-50 transition-colors flex items-center gap-2"
                    >
                      <span>➕ Add Dependent</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            <div className="text-white/40 text-[10px] mt-[5px]">
              {formattedDateStr} &nbsp;·&nbsp; {formattedTimeStr}
            </div>
            {/* Connected language selection pill directly beneath date field block */}
            <div className="relative" ref={langMenuRef}>
              <div 
                onClick={() => setIsHomeLangMenuOpen(!isHomeLangMenuOpen)}
                className="border border-white/20 bg-white/10 rounded-full px-3.5 py-1.5 flex items-center gap-2 max-w-fit mt-3 cursor-pointer hover:bg-white/20 transition-all select-none"
              >
                <IconLanguage className="w-3.5 h-3.5 text-white/90"/>
                <span className="text-white text-[13px] font-medium">
                  {currentLangName}
                </span>
                <IconChevronDown className={`w-3.5 h-3.5 text-white/60 transition-transform duration-200 ${isHomeLangMenuOpen ? 'rotate-180' : ''}`}/>
              </div>

              {isHomeLangMenuOpen && (
                <div className="absolute left-0 mt-1 w-[150px] bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
                  {[
                    { code: 'en', label: 'English' },
                    { code: 'kn', label: 'ಕನ್ನಡ' },
                    { code: 'hi', label: 'हिंदी' }
                  ].map((lang) => {
                    const isActive = i18n.language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        onClick={() => {
                          i18n.changeLanguage(lang.code);
                          setIsHomeLangMenuOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-[15px] flex items-center justify-between transition-colors ${
                          isActive 
                            ? 'bg-emerald-50/40 text-[#063D28] font-bold' 
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span>{lang.label}</span>
                        {isActive && (
                          <span className="w-2 h-2 rounded-full bg-[#063D28] block" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <HealthScoreRing score={78} />
        </div>
      </div>

      {/* Content Area with Negative Margin */}
      <div className="relative z-10 -mt-[18px] rounded-t-[20px] bg-[#F7FAF8] px-3.5 pt-3.5 pb-20">
        


        {/* Scan Hero Button */}
        <div 
          onClick={() => navigate('/scan')}
          className="bg-[#063D28] border border-[#0F6E56] rounded-2xl p-4 flex items-center gap-[14px] mb-3 cursor-pointer hover:opacity-95 active:scale-[0.99] transition-all"
        >
          <div className="w-[44px] h-[44px] bg-[#0F6E56] border border-[#1D9E75]/30 rounded-xl flex items-center justify-center shrink-0">
            <IconScan className="text-[#5DCAA5] w-[22px] h-[22px]"/>
          </div>
          <div className="flex-1 text-left">
            <div className="text-white text-[14px] font-semibold">{t('dashboard.scan_prescription')}</div>
            <div className="text-[#5DCAA5] text-[11px] mt-0.5">{t('dashboard.scan_subtext')}</div>
          </div>
          <IconArrowRight className="text-[#1D9E75] w-[20px] h-[20px]"/>
        </div>

        {/* AI Insight Banner */}
        <div className="bg-white border border-[#D4ECE1] rounded-[14px] p-3 px-3.5 mb-3 flex gap-[11px] items-start shadow-sm">
          <div className="w-2 h-2 bg-[#1D9E75] rounded-full mt-1.5 shrink-0"></div>
          <div className="flex-1">
            <div className="text-[9px] text-[#0F6E56] font-semibold tracking-[0.8px] mb-[3px]">AI INSIGHT</div>
            <div className="text-[12px] text-[#18181B] leading-[1.45]">Glimepiride due in 2 hrs. Take with food — blood sugar patterns suggest a stable day.</div>
            <div className="text-[11px] text-[#0F6E56] font-medium mt-[5px] flex items-center gap-[3px] cursor-pointer hover:opacity-85">
              <span>View full insight</span>
              <IconArrowRight className="w-[13px] h-[13px]" />
            </div>
          </div>
        </div>

        {/* ABDM Digital Health Locker Banner */}
        <div 
          onClick={() => setIsAbhaModalOpen(true)}
          className="bg-gradient-to-r from-[#042B1C] to-[#0F6E56] border border-[#063D28] rounded-[16px] p-3.5 mb-3 flex items-center justify-between shadow-sm cursor-pointer hover:opacity-95 active:scale-[0.99] transition-all text-white"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-bold text-white">ABHA Digital Health Locker</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                  ABDM
                </span>
              </div>
              <div className="text-[10px] text-emerald-100/80 mt-0.5">
                Official NRCES FHIR Locker &amp; Aadhaar e-KYC Card
              </div>
            </div>
          </div>
          <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0">
            <IconArrowRight className="text-white w-4 h-4" />
          </div>
        </div>

        {/* Health Tool Grid Title */}
        <div className="flex justify-between items-center mb-2 px-1">
          <span className="text-[#18181B] text-[13px] font-semibold">{t('dashboard.health_tools')}</span>
          <span 
            onClick={() => navigate('/meds')}
            className="text-[#0F6E56] text-[11px] font-medium cursor-pointer hover:opacity-80"
          >
            {t('dashboard.view_all')}
          </span>
        </div>

        {/* Health Tool Grid */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {/* Ask Arogya */}
          <div 
            onClick={() => navigate('/ask-arogya')}
            className="bg-white border border-[#E2EDE7] rounded-[14px] p-3 py-3.5 flex flex-col items-start shadow-sm cursor-pointer hover:opacity-90 active:opacity-80 transition-all active:scale-[0.98]"
          >
            <div className="bg-[#E1F5EE] w-9 h-9 rounded-[10px] flex items-center justify-center mb-[9px] shrink-0">
              <IconMessageChatbot className="w-[18px] h-[18px] text-[#0F6E56]" />
            </div>
            <div className="text-[#18181B] text-[12px] font-semibold mb-0.5">{t('tools.ask_arogya')}</div>
            <div className="text-[#6B7280] text-[10px] leading-normal">{t('tools.ask_arogya_sub')}</div>
          </div>
          
          {/* Drug Interactions */}
          <div 
            onClick={() => navigate('/interactions')}
            className="bg-white border border-[#E2EDE7] rounded-[14px] p-3 py-3.5 flex flex-col items-start shadow-sm cursor-pointer hover:opacity-90 active:opacity-80 transition-all active:scale-[0.98]"
          >
            <div className="bg-[#FAEEDA] w-9 h-9 rounded-[10px] flex items-center justify-center mb-[9px] shrink-0">
              <IconAlertTriangle className="w-[18px] h-[18px] text-[#633806]" />
            </div>
            <div className="text-[#18181B] text-[12px] font-semibold mb-0.5">{t('tools.interactions')}</div>
            <div className="text-[#6B7280] text-[10px] leading-normal">{t('tools.interactions_sub')}</div>
          </div>

          {/* Symptom Checker */}
          <div 
            onClick={() => navigate('/symptoms')}
            className="bg-white border border-[#E2EDE7] rounded-[14px] p-3 py-3.5 flex flex-col items-start shadow-sm cursor-pointer hover:opacity-90 active:opacity-80 transition-all active:scale-[0.98]"
          >
            <div className="bg-[#E6F1FB] w-9 h-9 rounded-[10px] flex items-center justify-center mb-[9px] shrink-0">
              <IconStethoscope className="w-[18px] h-[18px] text-[#0C447C]" />
            </div>
            <div className="text-[#18181B] text-[12px] font-semibold mb-0.5">{t('tools.symptom_checker')}</div>
            <div className="text-[#6B7280] text-[10px] leading-normal">{t('tools.symptom_sub')}</div>
          </div>

          {/* Lab Reports */}
          <div 
            onClick={() => navigate('/reports')}
            className="bg-white border border-[#E2EDE7] rounded-[14px] p-3 py-3.5 flex flex-col items-start shadow-sm cursor-pointer hover:opacity-90 active:opacity-80 transition-all active:scale-[0.98]"
          >
            <div className="bg-[#EEEDFE] w-9 h-9 rounded-[10px] flex items-center justify-center mb-[9px] shrink-0">
              <IconTestPipe className="w-[18px] h-[18px] text-[#534AB7]" />
            </div>
            <div className="text-[#18181B] text-[12px] font-semibold mb-0.5">{t('tools.lab_reports')}</div>
            <div className="text-[#6B7280] text-[10px] leading-normal">{t('tools.lab_sub')}</div>
          </div>
        </div>

        {/* Schedule List Title */}
        <div className="flex justify-between items-center mb-2 px-1">
          <span className="text-[#18181B] text-[13px] font-semibold">{t('dashboard.today_schedule')}</span>
          <span 
            onClick={() => navigate('/meds')}
            className="text-[#0F6E56] text-[11px] font-medium cursor-pointer hover:opacity-80"
          >
            {t('dashboard.view_all')}
          </span>
        </div>



        {/* Schedule List */}
        <div className="bg-white border border-[#E2EDE7] rounded-[14px] overflow-hidden shadow-sm mb-3">
          <div className="flex flex-col">
            {displayMeds.map((med, index) => {
              const statusLower = String(med.status).toLowerCase();
              const isTaken = statusLower === 'taken' || statusLower === 'done';
              const isPending = statusLower === 'pending';
              
              let pillClass = "status-pill text-[10px] px-2 py-[3px] rounded-full font-semibold shrink-0 select-none";
              let pillText = "";
              
              if (isTaken) {
                pillClass += " bg-[#E1F5EE] text-[#085041]";
                pillText = t('status.taken');
              } else if (isPending) {
                pillClass += " bg-[#FAEEDA] text-[#633806]";
                pillText = t('status.pending');
              } else {
                pillClass += " bg-[#E6F1FB] text-[#0C447C]";
                pillText = t('status.scheduled');
              }

              return (
                <div key={med.id || index} className="flex items-center gap-[10px] px-3.5 py-[9px] border-b border-[#F7FAF8] last:border-b-0">
                  <div className="flex flex-col items-center min-w-[36px]">
                    <div className="text-[10px] text-[#6B7280] font-medium">{med.time}</div>
                    <div className="w-[1px] h-[10px] bg-[#E2EDE7] my-[2px]"></div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[12px] font-semibold text-[#18181B] truncate">{med.name}</h4>
                    <p className="text-[10px] text-[#6B7280] mt-[1px] truncate">{med.dosage || med.frequency || '1 tablet'}</p>
                  </div>
                  <div 
                    onClick={() => handleStatusUpdate(med.id || med._id, med.status)}
                    className={`${pillClass} ${isPending ? 'cursor-pointer hover:brightness-95 active:scale-[0.97] transition-all' : ''}`}
                  >
                    {pillText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-[9px] text-[#B0BAC5] text-center pb-3 tracking-[0.3px] mt-6 select-none">
          {t('dashboard.disclaimer')}
        </p>

      </div>

      {/* Add Dependent Modal */}
      {isAddDependentModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
          <div className="bg-white rounded-[20px] shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-[#063D28] p-4 text-white text-center font-bold text-lg">
              Add New Dependent
            </div>
            <form onSubmit={handleAddDependentSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wide mb-1">Full Name</label>
                <input type="text" required value={newDependentForm.name} onChange={e => setNewDependentForm({...newDependentForm, name: e.target.value})} className="w-full border border-[#E2EDE7] rounded-xl px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:border-[#1D9E75] transition-colors" placeholder="e.g. Ramesh Kumar" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wide mb-1">Relationship</label>
                <select required value={newDependentForm.relation} onChange={e => setNewDependentForm({...newDependentForm, relation: e.target.value})} className="w-full border border-[#E2EDE7] rounded-xl px-3 py-2 text-sm text-[#18181B] bg-white focus:outline-none focus:border-[#1D9E75] transition-colors">
                  <option value="" disabled>Select relation...</option>
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Child">Child</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wide mb-1">Blood Group</label>
                  <input type="text" value={newDependentForm.bloodGroup} onChange={e => setNewDependentForm({...newDependentForm, bloodGroup: e.target.value})} className="w-full border border-[#E2EDE7] rounded-xl px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:border-[#1D9E75] transition-colors" placeholder="e.g. O+" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wide mb-1">Allergies</label>
                  <input type="text" value={newDependentForm.allergies} onChange={e => setNewDependentForm({...newDependentForm, allergies: e.target.value})} className="w-full border border-[#E2EDE7] rounded-xl px-3 py-2 text-sm text-[#18181B] focus:outline-none focus:border-[#1D9E75] transition-colors" placeholder="e.g. Penicillin" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsAddDependentModalOpen(false)} className="flex-1 bg-gray-100 text-gray-600 font-bold text-sm py-2.5 rounded-xl hover:bg-gray-200 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isAddingDependent} className="flex-1 bg-[#1D9E75] text-white font-bold text-sm py-2.5 rounded-xl hover:bg-[#0F6E56] transition-colors disabled:opacity-50">
                  {isAddingDependent ? 'Saving...' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── ABDM / ABHA Card Modal ────────────────────────────────────── */}
      <AbhaCardModal
        isOpen={isAbhaModalOpen}
        onClose={() => setIsAbhaModalOpen(false)}
        initialUser={currentProfile}
      />

    </motion.div>
  );
}
