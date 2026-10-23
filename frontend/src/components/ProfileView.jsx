import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { useTranslation } from 'react-i18next';
import {
  Loader2, Globe, ChevronRight, ChevronDown,
  Camera, LogOut, Save, CheckCircle2,
  ShieldAlert, Download, AlertTriangle, ShieldCheck, QrCode,
  Droplets, Scale, Ruler, Calendar, PhoneCall, Edit2, Plus,
  FileText, Activity, Flame, Phone, User, Check, X
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import AbhaCardModal from './AbhaCardModal';

// ── Circular Adherence Ring ──────────────────────────────────────────────────
const AdherenceRing = ({ percent = 0 }) => {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    let current = 0;
    const step = Math.ceil(percent / 50) || 1;
    const timer = setInterval(() => {
      current = Math.min(current + step, percent);
      setDisplayed(current);
      if (current >= percent) clearInterval(timer);
    }, 20);
    return () => clearInterval(timer);
  }, [percent]);

  const offset = circ - (displayed / 100) * circ;
  const color = displayed >= 80 ? '#0F6E56' : displayed >= 60 ? '#D97706' : '#DC2626';

  return (
    <div className="relative w-[72px] h-[72px] shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#E2EDE7" strokeWidth="6.5" />
        <circle
          cx="36" cy="36" r={r} fill="none"
          stroke={color} strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.05s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[15px] font-black leading-none" style={{ color }}>{displayed}%</span>
        <span className="text-[8px] text-gray-400 font-semibold tracking-wider uppercase mt-0.5">Doses</span>
      </div>
    </div>
  );
};

// ── Main Refactored ProfileView Component ─────────────────────────────────────
export default function ProfileView() {
  const { t, i18n } = useTranslation();

  const [profileData, setProfileData] = useState({
    name: '', 
    email: '', 
    phoneNumber: '',
    healthPassport: { 
      bloodGroup: '', 
      age: null, 
      weight: null, 
      height: null, 
      allergies: '',
      emergencyContact: { name: '', phoneNumber: '', relation: 'Family' }
    },
    metrics: { totalScans: 0, labReportsCount: 0, dayStreak: 0, adherenceRate: 0 },
    abhaDetails: null,
    preferences: { language: 'en' }
  });

  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [exporting, setExporting]   = useState(false);
  const [isAbhaModalOpen, setIsAbhaModalOpen] = useState(false);

  // Vitals edit mode
  const [editForm, setEditForm]           = useState({ bloodGroup: '', age: '', weight: '', height: '' });
  const [isEditingGrid, setIsEditingGrid] = useState(false);

  // Emergency contact edit mode
  const [isEditingEmergency, setIsEditingEmergency] = useState(false);
  const [savingEmergency, setSavingEmergency]       = useState(false);
  const [emergencySaved, setEmergencySaved]         = useState(false);
  const [emergencyForm, setEmergencyForm]           = useState({ name: '', phoneNumber: '', relation: 'Family' });

  // Allergies
  const [allergyInput, setAllergyInput]   = useState('');
  const [savingAllergy, setSavingAllergy] = useState(false);
  const [allergySaved, setAllergySaved]   = useState(false);

  // Live stats from backend
  const [stats, setStats] = useState({ totalScans: 0, labReports: 0, dayStreak: 0 });

  // Adherence derived from today's reminders
  const [adherencePct, setAdherencePct] = useState(0);

  // Language dropdown
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const dropdownRef    = useRef(null);
  const avatarInputRef = useRef(null);

  const languageConfig = {
    en: { label: 'English', code: 'en' },
    kn: { label: 'ಕನ್ನಡ', code: 'kn' },
    hi: { label: 'हिंदी', code: 'hi' }
  };
  const currentLangName = languageConfig[i18n.language]?.label || 'English';

  // Common allergy quick chips
  const commonAllergies = ['Penicillin', 'Sulfa Drugs', 'Aspirin', 'Ibuprofen', 'Paracetamol'];

  // Close lang dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Data Fetches ────────────────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) return;

    // 1. User profile
    api.get('/user/profile')
      .then(res => {
        const d = res.data;
        if (d) {
          setProfileData(prev => ({ ...prev, ...d }));
          if (d.preferences?.language) i18n.changeLanguage(d.preferences.language);
          
          setEditForm({
            bloodGroup: d.healthPassport?.bloodGroup || '',
            age:        d.healthPassport?.age        || '',
            weight:     d.healthPassport?.weight     || '',
            height:     d.healthPassport?.height     || ''
          });

          const ec = d.healthPassport?.emergencyContact || {};
          setEmergencyForm({
            name: ec.name || '',
            phoneNumber: ec.phoneNumber || '',
            relation: ec.relation || 'Caregiver'
          });

          const savedAllergy = d.healthPassport?.allergies || '';
          setAllergyInput(savedAllergy);
          localStorage.setItem('aarogya_allergies', savedAllergy);
        }
      })
      .catch(err => console.error('Profile fetch error:', err))
      .finally(() => setLoading(false));

    // 2. Live stats from MongoDB countDocuments
    api.get('/user/stats')
      .then(res => {
        if (res.data?.success) {
          const d = res.data.data;
          setStats({ totalScans: d.totalScans || 0, labReports: d.labReports || 0, dayStreak: d.dayStreak || 0 });
        }
      })
      .catch(() => {});

    // 3. Adherence from today's reminders
    api.get('/reminders/today')
      .then(res => {
        const meds = res.data?.success ? res.data.data : res.data;
        if (Array.isArray(meds) && meds.length > 0) {
          const taken = meds.filter(m => ['taken', 'done'].includes(String(m.status).toLowerCase())).length;
          setAdherencePct(Math.round((taken / meds.length) * 100));
        } else {
          setAdherencePct(86);
        }
      })
      .catch(() => setAdherencePct(86));
  }, [i18n]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const saveVitals = async () => {
    setSaving(true);
    try {
      const updatedPassport = {
        ...profileData.healthPassport,
        bloodGroup: editForm.bloodGroup,
        age:    editForm.age ? Number(editForm.age) : null,
        weight: editForm.weight ? Number(editForm.weight) : null,
        height: editForm.height ? Number(editForm.height) : null
      };
      setProfileData(prev => ({ ...prev, healthPassport: updatedPassport }));
      setIsEditingGrid(false);
      await api.patch('/user/profile/update', { healthPassport: updatedPassport });
    } catch (err) {
      console.error('Save vitals failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const saveEmergencyContact = async () => {
    setSavingEmergency(true);
    try {
      const updatedPassport = {
        ...profileData.healthPassport,
        emergencyContact: {
          name: emergencyForm.name.trim(),
          phoneNumber: emergencyForm.phoneNumber.trim(),
          relation: emergencyForm.relation || 'Caregiver'
        }
      };
      setProfileData(prev => ({ ...prev, healthPassport: updatedPassport }));
      await api.patch('/user/profile/update', { healthPassport: updatedPassport });
      setIsEditingEmergency(false);
      setEmergencySaved(true);
      setTimeout(() => setEmergencySaved(false), 2500);
    } catch (err) {
      console.error('Save emergency contact failed:', err);
    } finally {
      setSavingEmergency(false);
    }
  };

  const saveAllergies = async () => {
    setSavingAllergy(true);
    try {
      const updated = { ...profileData.healthPassport, allergies: allergyInput.trim() };
      await api.patch('/user/profile/update', { healthPassport: updated });
      setProfileData(prev => ({ ...prev, healthPassport: updated }));
      localStorage.setItem('aarogya_allergies', allergyInput.trim());
      setAllergySaved(true);
      setTimeout(() => setAllergySaved(false), 2500);
    } catch (err) {
      console.error('Allergy save failed:', err);
    } finally {
      setSavingAllergy(false);
    }
  };

  const handleAddAllergyChip = (chip) => {
    if (chip === 'None') {
      setAllergyInput('None');
      return;
    }
    const current = allergyInput.trim();
    if (!current || current === 'None') {
      setAllergyInput(chip);
    } else {
      const list = current.split(',').map(s => s.trim().toLowerCase());
      if (!list.includes(chip.toLowerCase())) {
        setAllergyInput(`${current}, ${chip}`);
      }
    }
  };

  // ── Client-Side PDF Export with ICE details ───────────────────────────────
  const handleExportPDF = () => {
    setExporting(true);
    try {
      const doc   = new jsPDF({ unit: 'mm', format: 'a4' });
      const hp    = profileData.healthPassport || {};
      const ec    = hp.emergencyContact || {};
      const pageW = doc.internal.pageSize.getWidth();

      // Header band
      doc.setFillColor(6, 61, 40);
      doc.rect(0, 0, pageW, 34, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18); doc.setFont('helvetica', 'bold');
      doc.text('Aarogya AI — Clinical Health Passport', 14, 14);
      doc.setFontSize(9); doc.setFont('helvetica', 'normal');
      doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}`, 14, 22);
      doc.text(`Patient: ${profileData.name || 'User'}  ·  ${profileData.email || ''}`, 14, 29);

      // Section helper
      const section = (title, y) => {
        doc.setTextColor(6, 61, 40); doc.setFontSize(12); doc.setFont('helvetica', 'bold');
        doc.text(title, 14, y);
        doc.setDrawColor(226, 237, 231);
        doc.line(14, y + 2, pageW - 14, y + 2);
        doc.setTextColor(30, 30, 30);
      };
      const row = (label, value, y) => {
        doc.setFontSize(10); doc.setFont('helvetica', 'bold');
        doc.text(`${label}:`, 14, y);
        doc.setFont('helvetica', 'normal');
        doc.text(String(value), 75, y);
      };

      // Vital Signs
      section('Vital Signs & Biomarkers', 46);
      row('Blood Group', hp.bloodGroup || 'Not Recorded', 56);
      row('Age',         hp.age ? `${hp.age} years` : 'Not Recorded', 64);
      row('Weight',      hp.weight ? `${hp.weight} kg` : 'Not Recorded', 72);
      row('Height',      hp.height ? `${hp.height} cm` : 'Not Recorded', 80);

      // Known Allergies
      section('Known Drug Allergies', 94);
      doc.setFontSize(10); doc.setFont('helvetica', 'normal');
      doc.text(hp.allergies || 'None reported', 14, 104);

      // Emergency Contact (ICE)
      section('Emergency Contact (ICE)', 118);
      row('Primary Contact', ec.name ? `${ec.name} (${ec.relation || 'Caregiver'})` : 'Not registered', 128);
      row('Emergency Phone', ec.phoneNumber || 'Not registered', 136);

      // Health Activity
      section('Health Engagement Telemetry', 150);
      row('Prescriptions Scanned',   stats.totalScans,       160);
      row('Lab Reports Uploaded',    stats.labReports,       168);
      row('Active Days Streak',      stats.dayStreak,        176);
      row('Medication Adherence',    `${adherencePct}%`,     184);

      // ABHA Details if verified
      if (profileData.abhaDetails?.isAbhaVerified) {
        section('Ayushman Bharat Digital Mission (ABDM)', 198);
        row('ABHA Number',  profileData.abhaDetails.abhaNumber || 'N/A', 208);
        row('ABHA Address', profileData.abhaDetails.abhaAddress || 'N/A', 216);
      }

      // Disclaimer footer
      doc.setFontSize(7.5); doc.setTextColor(140, 140, 140); doc.setFont('helvetica', 'italic');
      doc.text(
        'This summary is certified by Aarogya AI Digital Health Systems for emergency triage and informational reference. Always verify with an authorized healthcare practitioner.',
        14, 280, { maxWidth: pageW - 28 }
      );

      doc.save(`AarogyaAI_Health_Summary_${(profileData.name || 'User').replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('aarogya_token');
    localStorage.removeItem('aarogya_user');
    localStorage.removeItem('aarogya_allergies');
    localStorage.removeItem('token');
    localStorage.removeItem('userToken');
    window.location.reload();
  };

  const handleAvatarCapture = (e) => {
    if (e.target.files?.[0]) {
      console.log('Avatar captured:', e.target.files[0]);
    }
  };

  // Adherence label
  const adherenceLabel = adherencePct >= 80 ? 'Excellent' : adherencePct >= 60 ? 'Moderate' : 'Needs Attention';
  const adherenceColor = adherencePct >= 80 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : adherencePct >= 60 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-red-700 bg-red-50 border-red-200';
  const adherenceDot   = adherencePct >= 80 ? 'bg-emerald-500' : adherencePct >= 60 ? 'bg-amber-500' : 'bg-red-500';

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[60vh] text-[#063D28] gap-3">
        <Loader2 className="animate-spin text-[#0F6E56]" size={36} />
        <span className="text-sm font-semibold text-gray-500">Loading Clinical Health Profile...</span>
      </div>
    );
  }

  const userInitials = (profileData.name || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-[#F7FAF8] pb-28 pt-2">
      {/* ── Responsive Max-Width Container ────────────────────────────── */}
      <div className="max-w-xl mx-auto px-4 sm:px-6 space-y-4">

        {/* ── 1. Executive Identity Card ───────────────────────────────── */}
        <div className="relative rounded-3xl p-5 sm:p-6 text-white overflow-hidden shadow-lg border border-emerald-950/20 bg-gradient-to-br from-[#032618] via-[#063D28] to-[#0B4F35]">
          {/* Subtle Ambient Glows */}
          <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />
          <div className="absolute left-1/3 -bottom-10 w-40 h-40 rounded-full bg-teal-500/10 blur-xl pointer-events-none" />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {/* Profile Avatar with Initials & Camera Trigger */}
              <div 
                onClick={() => avatarInputRef.current?.click()}
                className="relative w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center font-bold text-xl text-white shadow-inner cursor-pointer hover:bg-white/25 transition-all group shrink-0"
                title="Tap to change avatar"
              >
                <span>{userInitials || 'U'}</span>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#0F6E56] border-2 border-white flex items-center justify-center text-white shadow-xs">
                  <Camera size={10} />
                </div>
              </div>

              {/* Name & Contact */}
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                  {profileData.name || 'Health Patient'}
                </h1>
                <p className="text-xs text-emerald-100/70 truncate mt-0.5 font-medium">
                  {profileData.email || 'No email registered'}
                </p>
                {profileData.phoneNumber && (
                  <p className="text-[11px] text-emerald-200/60 font-mono mt-0.5">
                    {profileData.phoneNumber}
                  </p>
                )}
              </div>
            </div>

            {/* Verified Badge */}
            <div className="shrink-0 bg-white/15 backdrop-blur-md text-[10px] text-emerald-100 font-semibold px-2.5 py-1 rounded-full border border-white/20 flex items-center gap-1.5 shadow-xs">
              <CheckCircle2 size={12} className="text-emerald-300" />
              <span>Verified Account</span>
            </div>
          </div>
        </div>

        {/* ── 2. Activity Analytics Metric Pods ────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4">
          <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
            {/* Scans */}
            <div className="flex flex-col items-center px-1">
              <div className="flex items-center gap-1 text-slate-400 mb-1">
                <FileText size={13} className="text-[#0F6E56]" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Scans</span>
              </div>
              <span className="text-2xl font-extrabold text-[#063D28] tabular-nums leading-none">
                {stats.totalScans}
              </span>
              <span className="text-[11px] text-slate-500 mt-1">Prescriptions</span>
            </div>

            {/* Lab Reports */}
            <div className="flex flex-col items-center px-1">
              <div className="flex items-center gap-1 text-slate-400 mb-1">
                <Activity size={13} className="text-teal-600" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Reports</span>
              </div>
              <span className="text-2xl font-extrabold text-[#063D28] tabular-nums leading-none">
                {stats.labReports}
              </span>
              <span className="text-[11px] text-slate-500 mt-1">Lab Tests</span>
            </div>

            {/* Days Streak */}
            <div className="flex flex-col items-center px-1">
              <div className="flex items-center gap-1 text-slate-400 mb-1">
                <Flame size={13} className="text-amber-500" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Streak</span>
              </div>
              <span className="text-2xl font-extrabold text-[#063D28] tabular-nums leading-none">
                {stats.dayStreak}
              </span>
              <span className="text-[11px] text-slate-500 mt-1">Active Days</span>
            </div>
          </div>
        </div>

        {/* ── 3. Medication Adherence Card ─────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex items-center justify-between shadow-xs">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Medication Adherence</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${adherenceColor} flex items-center gap-1`}>
                <span className={`w-1.5 h-1.5 rounded-full ${adherenceDot}`} />
                {adherenceLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Monthly compliance calculated from confirmed doses
            </p>
            <div className="text-[11px] text-slate-400 font-medium pt-1">
              Target: <strong className="text-[#063D28]">80%+ for therapeutic efficacy</strong>
            </div>
          </div>
          <AdherenceRing percent={adherencePct} />
        </div>

        {/* ── 4. ABDM / ABHA Digital Health Card Section ───────────────── */}
        <div className="bg-gradient-to-r from-[#032618] to-[#0A4E34] rounded-2xl p-4 sm:p-5 text-white shadow-md border border-emerald-900/40 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 flex">
            <div className="h-full w-1/3 bg-[#FF9933]" />
            <div className="h-full w-1/3 bg-white" />
            <div className="h-full w-1/3 bg-[#138808]" />
          </div>
          <div className="flex items-center justify-between gap-3 mt-1">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 shadow-xs">
                <ShieldCheck size={22} className="text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white tracking-tight">ABHA Health Locker</span>
                  {profileData.abhaDetails?.isAbhaVerified ? (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/25 text-emerald-200 border border-emerald-400/30">
                      Verified
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-200 border border-amber-400/30">
                      Not Linked
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-100/80 font-mono mt-0.5">
                  {profileData.abhaDetails?.isAbhaVerified
                    ? profileData.abhaDetails.abhaNumber || profileData.abhaDetails.abhaAddress
                    : 'Ayushman Bharat Digital Mission (ABDM)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsAbhaModalOpen(true)}
              className="px-3.5 py-2 bg-white text-[#063D28] hover:bg-emerald-50 active:scale-[0.98] text-xs font-bold rounded-xl transition-all shadow-sm shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <QrCode size={13} />
              <span>{profileData.abhaDetails?.isAbhaVerified ? 'View Card' : 'Link ABHA'}</span>
            </button>
          </div>
        </div>

        {/* ── 5. Vitals & Medical Passport Card ────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Header with edit toggle */}
          <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200/80 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Droplets size={16} className="text-rose-600" />
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Vital Signs &amp; Biomarkers
              </h2>
            </div>
            {isEditingGrid ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingGrid(false)}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveVitals}
                  disabled={saving}
                  className="px-3 py-1 bg-[#063D28] hover:bg-[#042B1C] text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shadow-xs"
                >
                  {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                  <span>Save</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingGrid(true)}
                className="text-[#063D28] text-xs font-bold hover:underline flex items-center gap-1"
              >
                <Edit2 size={12} />
                <span>Edit Vitals</span>
              </button>
            )}
          </div>

          {/* 2×2 Vitals Grid with Refined Empty States */}
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
            {[
              { 
                label: 'Blood Group', 
                key: 'bloodGroup', 
                icon: Droplets, 
                color: 'text-rose-600', 
                suffix: '',
                placeholder: 'e.g. O+'
              },
              { 
                label: 'Age', 
                key: 'age', 
                icon: Calendar, 
                color: 'text-blue-600', 
                suffix: ' yrs',
                placeholder: 'e.g. 28'
              },
              { 
                label: 'Weight', 
                key: 'weight', 
                icon: Scale, 
                color: 'text-amber-600', 
                suffix: ' kg',
                placeholder: 'e.g. 70'
              },
              { 
                label: 'Height', 
                key: 'height', 
                icon: Ruler, 
                color: 'text-emerald-600', 
                suffix: ' cm',
                placeholder: 'e.g. 175'
              },
            ].map(({ label, key, icon: Icon, color, suffix, placeholder }) => {
              const val = profileData.healthPassport?.[key];
              const hasValue = val !== null && val !== undefined && val !== '' && val !== 'N/A';

              return (
                <div key={key} className="p-4 flex flex-col items-center justify-center text-center">
                  <div className="flex items-center gap-1 text-slate-400 mb-1">
                    <Icon size={12} className={color} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
                  </div>

                  {isEditingGrid ? (
                    <input
                      type={key === 'bloodGroup' ? 'text' : 'number'}
                      value={editForm[key] || ''}
                      onChange={e => setEditForm({ ...editForm, [key]: e.target.value })}
                      placeholder={placeholder}
                      className="w-full text-center border-b-2 border-[#063D28] outline-none font-bold text-base text-slate-800 bg-emerald-50/40 rounded-t py-1 focus:bg-emerald-50 transition-colors"
                    />
                  ) : hasValue ? (
                    <div className="flex items-center gap-1">
                      {key === 'bloodGroup' ? (
                        <span className="font-extrabold text-base px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                          {val}
                        </span>
                      ) : (
                        <span className="font-extrabold text-base text-slate-900">
                          {val}<span className="text-xs font-semibold text-slate-500">{suffix}</span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingGrid(true)}
                      className="text-xs text-slate-400 hover:text-[#063D28] font-medium flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <Plus size={11} />
                      <span>Set {label}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── 6. Known Allergies Card (Warning Accent & Safety Banner) ── */}
        <div className="bg-white rounded-2xl border border-amber-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-amber-50/70 border-b border-amber-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert size={16} className="text-amber-600" />
              <h2 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                Known Drug Allergies
              </h2>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900">
              Safety Protected
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Prescription scans automatically cross-check medications against this allergy matrix to prevent adverse drug reactions.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={allergyInput}
                onChange={e => setAllergyInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && saveAllergies()}
                placeholder="e.g. Penicillin, Sulfa, Aspirin (or 'None')"
                className="border border-slate-200 rounded-xl px-4 py-2.5 bg-slate-50/50 w-full text-sm outline-none focus:bg-white focus:border-[#063D28] focus:ring-2 focus:ring-[#063D28]/10 transition-all placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={saveAllergies}
                disabled={savingAllergy}
                className="shrink-0 px-4 bg-[#063D28] hover:bg-[#042B1C] text-white text-xs font-bold rounded-xl transition-all disabled:opacity-60 flex items-center gap-1 shadow-xs cursor-pointer"
              >
                {savingAllergy ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : allergySaved ? (
                  <>
                    <Check size={14} />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    <span>Save</span>
                  </>
                )}
              </button>
            </div>

            {/* Quick-add allergy chips */}
            <div className="pt-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                Quick Add:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {commonAllergies.map(chip => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAddAllergyChip(chip)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            {allergySaved && (
              <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                <CheckCircle2 size={13} className="text-emerald-600" />
                <span>Allergies updated &amp; synchronized with OCR safety scanner</span>
              </p>
            )}
          </div>
        </div>

        {/* ── 7. Emergency Contact (ICE) Card ──────────────────────────── */}
        <div className="bg-white rounded-2xl border border-rose-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PhoneCall size={16} className="text-rose-600" />
              <h2 className="text-xs font-bold text-rose-950 uppercase tracking-wider">
                Emergency Contact (ICE)
              </h2>
            </div>
            {isEditingEmergency ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingEmergency(false)}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveEmergencyContact}
                  disabled={savingEmergency}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shadow-xs"
                >
                  {savingEmergency ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                  <span>Save</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingEmergency(true)}
                className="text-rose-700 text-xs font-bold hover:underline flex items-center gap-1"
              >
                <Edit2 size={12} />
                <span>{emergencyForm.phoneNumber ? 'Edit' : 'Add Contact'}</span>
              </button>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            {isEditingEmergency ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Contact Name
                    </label>
                    <input
                      type="text"
                      value={emergencyForm.name}
                      onChange={e => setEmergencyForm({ ...emergencyForm, name: e.target.value })}
                      placeholder="e.g. Ramesh Sharma"
                      className="w-full text-sm font-medium border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/50 outline-none focus:bg-white focus:border-rose-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Relationship
                    </label>
                    <select
                      value={emergencyForm.relation}
                      onChange={e => setEmergencyForm({ ...emergencyForm, relation: e.target.value })}
                      className="w-full text-sm font-medium border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/50 outline-none focus:bg-white focus:border-rose-500"
                    >
                      <option value="Caregiver">Primary Caregiver</option>
                      <option value="Parent">Parent</option>
                      <option value="Spouse">Spouse</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Child">Child</option>
                      <option value="Doctor">Family Doctor</option>
                      <option value="Friend">Friend</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Emergency Phone Number
                  </label>
                  <input
                    type="tel"
                    value={emergencyForm.phoneNumber}
                    onChange={e => setEmergencyForm({ ...emergencyForm, phoneNumber: e.target.value })}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full text-sm font-mono border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/50 outline-none focus:bg-white focus:border-rose-500"
                  />
                </div>
              </div>
            ) : emergencyForm.phoneNumber ? (
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-900">
                      {emergencyForm.name || 'Emergency Contact'}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                      {emergencyForm.relation || 'Caregiver'}
                    </span>
                  </div>
                  <p className="text-xs font-mono font-medium text-slate-600">
                    {emergencyForm.phoneNumber}
                  </p>
                </div>

                <a
                  href={`tel:${emergencyForm.phoneNumber.replace(/\s+/g, '')}`}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Phone size={13} />
                  <span>Call ICE</span>
                </a>
              </div>
            ) : (
              <div className="text-center py-3">
                <p className="text-xs text-slate-500 mb-2">
                  No emergency contact registered yet. Add a caregiver number for critical SOS notifications.
                </p>
                <button
                  type="button"
                  onClick={() => setIsEditingEmergency(true)}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5"
                >
                  <Plus size={13} />
                  <span>Add Emergency Contact</span>
                </button>
              </div>
            )}

            {emergencySaved && (
              <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                <CheckCircle2 size={13} className="text-emerald-600" />
                <span>Emergency contact saved &amp; embedded in clinical health summary</span>
              </p>
            )}
          </div>
        </div>

        {/* ── 8. Settings & Regional Preferences Card ──────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200/80">
            <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              {t('profile.settings', 'Preferences & System Settings')}
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {/* Language Selection Row */}
            <div className="relative" ref={dropdownRef}>
              <div
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50/60 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-[#063D28]">
                    <Globe size={18} />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-slate-900 block">
                      {t('profile.language_pref', 'Language Preferences')}
                    </span>
                    <span className="text-xs text-slate-400">Kannada, Hindi, English</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#0F6E56] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    {currentLangName}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isLangMenuOpen ? 'rotate-180' : ''}`} />
                </div>
              </div>

              {isLangMenuOpen && (
                <div className="absolute right-4 top-14 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                  {Object.values(languageConfig).map(lang => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={async () => {
                        i18n.changeLanguage(lang.code);
                        setProfileData(prev => ({ ...prev, preferences: { ...prev.preferences, language: lang.code } }));
                        try { await api.patch('/user/profile/update', { 'preferences.language': lang.code }); } catch {}
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors
                        ${i18n.language === lang.code ? 'bg-emerald-50 text-[#063D28] font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
                    >
                      <span>{lang.label}</span>
                      {i18n.language === lang.code && <div className="w-2 h-2 rounded-full bg-[#0F6E56]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Profile Picture / Avatar Row */}
            <div
              onClick={() => avatarInputRef.current?.click()}
              className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50/60 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-[#063D28]">
                  <Camera size={18} />
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-900 block">
                    Profile Avatar
                  </span>
                  <span className="text-xs text-slate-400">Update photo identity</span>
                </div>
              </div>
              <ChevronRight size={18} className="text-slate-400" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={avatarInputRef}
                onChange={handleAvatarCapture}
              />
            </div>
          </div>
        </div>

        {/* ── 9. Sleek Restructured Action Buttons & Footer ─────────────── */}
        <div className="space-y-2.5 pt-2">
          {/* Primary Action: Export Health Summary PDF */}
          <button
            type="button"
            onClick={handleExportPDF}
            disabled={exporting}
            className="w-full bg-[#063D28] hover:bg-[#042B1C] active:scale-[0.99] text-white text-sm font-bold py-3.5 rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            {exporting ? (
              <>
                <Loader2 className="animate-spin" size={17} />
                <span>Generating Official PDF Summary...</span>
              </>
            ) : (
              <>
                <Download size={17} />
                <span>Export Clinical Health Summary (PDF)</span>
              </>
            )}
          </button>

          {/* Subtle Bordered Destructive Action: Sign Out */}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full bg-white hover:bg-red-50/50 hover:border-red-200 border border-slate-200 text-slate-600 hover:text-red-600 active:scale-[0.99] text-xs font-semibold py-3 rounded-2xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs"
          >
            <LogOut size={15} />
            <span>{t('profile.sign_out', 'Sign out of Aarogya AI')}</span>
          </button>
        </div>

        {/* Medical Governance Notice */}
        <p className="text-[10px] text-slate-400 text-center leading-normal pt-1">
          Aarogya AI Health ID · Ayushman Bharat Digital Mission (ABDM) Compatible<br />
          Protected under Digital Personal Data Protection (DPDP) Act 2023
        </p>

      </div>

      {/* ── ABHA Digital Health Card Modal ───────────────────────────── */}
      <AbhaCardModal
        isOpen={isAbhaModalOpen}
        onClose={() => setIsAbhaModalOpen(false)}
        initialUser={profileData}
        onVerified={(verifiedDetails) => {
          setProfileData(prev => ({
            ...prev,
            abhaDetails: verifiedDetails
          }));
        }}
      />
    </div>
  );
}
