import React, { useState, useRef } from 'react';
import {
  Settings,
  Globe,
  Bell,
  Shield,
  Info,
  HelpCircle,
  LogOut,
  ChevronRight,
  ChevronDown,
  Lock,
  Download,
  Trash2,
  Camera
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import { useApiQuery } from '../hooks/useApiQuery';
import {
  Card,
  Avatar,
  Toggle,
  SectionTitle,
  PrimaryButton,
  BottomSheet,
  Skeleton,
  ErrorState
} from './shared';

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'hi', label: 'हिंदी (Hindi)' }
];

export default function ProfileView() {
  const { i18n } = useTranslation();
  const {
    themeMode,
    setTheme,
    use24Hour,
    toggle24Hour,
    showToast,
    triggerRefresh
  } = useAppContext();

  const hasToken = Boolean(localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken'));

  const {
    loading: profileLoading,
    data: profileData,
    error: profileError,
    refetch: refetchProfile,
    setData: setProfileData
  } = useApiQuery('/user/profile', { enabled: hasToken, initialData: null });

  const { data: statsData } = useApiQuery('/user/stats', { enabled: hasToken, initialData: null });
  const { data: remindersData } = useApiQuery('/reminders/today', { enabled: hasToken, initialData: [] });

  const avatarInputRef = useRef(null);
  const [avatarPreview, setAvatarPreview] = useState(() => localStorage.getItem('aarogya_avatar') || '');

  // Bottom sheets
  const [activeSheet, setActiveSheet] = useState(null); // 'settings' | 'details' | 'language' | 'privacy' | 'about' | 'help' | 'logout' | 'password'
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  // Change password state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');

  const user = profileData || {};
  const stats = statsData || {};
  const reminders = Array.isArray(remindersData) ? remindersData : [];

  const reportsCount = stats.labReports ?? 0;
  const medicinesCount = reminders.length;
  const visitsCount = stats.totalScans ?? 0;

  const currentLangLabel =
    LANGUAGE_OPTIONS.find(l => l.code === i18n.language)?.label.split(' ')[0] || 'English';

  const notifEnabled = user.preferences?.medicationReminders !== false;
  const osNotifDenied =
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'denied';

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setAvatarPreview(dataUrl);
      try {
        localStorage.setItem('aarogya_avatar', dataUrl);
      } catch {
        // ignore storage quota errors
      }
      showToast('Profile photo updated locally (no server avatar endpoint).', 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSelectLanguage = async (langCode) => {
    i18n.changeLanguage(langCode);
    setActiveSheet(null);
    try {
      await api.patch('/user/profile/update', {
        preferences: { ...(user.preferences || {}), language: langCode }
      });
      setProfileData(prev => ({
        ...(prev || {}),
        preferences: { ...(prev?.preferences || {}), language: langCode }
      }));
      showToast('Language preference saved', 'success');
      triggerRefresh();
    } catch (err) {
      console.error('[ProfileView] Language save failed:', err);
      showToast('Could not save language preference.', 'error');
    }
  };

  const handleToggleNotifications = async (nextVal) => {
    const prevPrefs = { ...(user.preferences || {}) };
    setProfileData(prev => ({
      ...(prev || {}),
      preferences: { ...(prev?.preferences || {}), medicationReminders: nextVal }
    }));

    try {
      await api.patch('/user/profile/update', {
        preferences: { ...prevPrefs, medicationReminders: nextVal }
      });
      showToast(nextVal ? 'Notifications enabled' : 'Notifications muted', 'success');
    } catch (err) {
      console.error('[ProfileView] Notifications toggle failed:', err);
      setProfileData(prev => ({ ...(prev || {}), preferences: prevPrefs }));
      showToast('Failed to save notification setting. Rolled back.', 'error');
    }
  };

  const handleDownloadData = async () => {
    try {
      const res = await api.get('/user/profile/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `AarogyaAI_Data_${(user.name || 'User').replace(/\s+/g, '_')}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      showToast('Health data exported', 'success');
    } catch (err) {
      console.error('[ProfileView] Export failed:', err);
      showToast('Failed to export health data.', 'error');
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwLoading(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      showToast('Password updated successfully', 'success');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setActiveSheet(null);
    } catch (err) {
      setPwError(err.response?.data?.error || 'Current password is incorrect.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleLogoutConfirm = () => {
    localStorage.removeItem('aarogya_token');
    localStorage.removeItem('aarogya_user');
    localStorage.removeItem('aarogya_allergies');
    localStorage.removeItem('token');
    localStorage.removeItem('userToken');
    window.location.reload();
  };

  if (profileLoading && !profileData) {
    return (
      <div style={{ background: 'var(--gradient-mint)' }} className="min-h-full p-4 space-y-4">
        <Skeleton lines={2} />
        <Skeleton lines={3} />
        <Skeleton lines={5} />
      </div>
    );
  }

  if (profileError && !profileData) {
    return (
      <div style={{ background: 'var(--gradient-mint)' }} className="min-h-full p-4 pt-10">
        <ErrorState message={profileError} onRetry={refetchProfile} />
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--gradient-mint)' }} className="min-h-full pb-10">
      {/* Top Area: Dark Green Gradient with Wavy Bottom Curve, NO title bar, NO back arrow */}
      <header
        style={{ background: 'var(--gradient-green)' }}
        className="relative text-white px-4 pt-6 pb-14 z-20"
      >
        {/* Top-right translucent settings gear */}
        <button
          type="button"
          onClick={() => setActiveSheet('settings')}
          aria-label="Open settings"
          className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Settings size={19} />
        </button>

        {/* Left: Large Avatar with white ring & green verified badge + Name & Email */}
        <div className="flex items-center gap-3.5 pr-12">
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            aria-label="Change profile photo"
            className="relative rounded-full ring-2 ring-white cursor-pointer shrink-0"
          >
            <Avatar name={user.name || 'User'} src={avatarPreview} size="lg" verified />
          </button>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />

          <div className="min-w-0">
            <h1 className="text-lg font-bold text-white leading-tight truncate">
              {user.name || 'Aarogya User'}
            </h1>
            <p className="text-xs text-white/80 truncate mt-0.5">
              {user.email || 'No email on file'}
            </p>
          </div>
        </div>

        <svg
          viewBox="0 0 430 28"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 right-0 w-full h-6 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M0,12 C110,30 310,-4 430,16 L430,28 L0,28 Z" fill="var(--color-mint-start)" />
        </svg>
      </header>

      <div className="px-4 -mt-8 relative z-30 space-y-4">
        {/* Overlapping Card: My Health Journey */}
        <Card className="p-4 space-y-3">
          <SectionTitle
            title="My Health Journey"
            actionLabel="View Details →"
            onAction={() => setActiveSheet('details')}
          />

          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'Reports', value: reportsCount },
              { label: 'Medicines', value: medicinesCount },
              { label: 'Visits', value: visitsCount }
            ].map(({ label, value }) => (
              <div
                key={label}
                style={{ backgroundColor: 'var(--color-mint-start)' }}
                className="rounded-2xl py-3 px-2 text-center"
              >
                <div className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                  {label}
                </div>
                <div className="text-lg font-bold text-[var(--color-text-primary)] mt-0.5 tabular-nums">
                  {value}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* White List Card */}
        <Card className="divide-y divide-[var(--border)] overflow-hidden">
          {/* Language */}
          <button
            type="button"
            onClick={() => setActiveSheet('language')}
            className="w-full flex items-center justify-between px-4 py-3.5 min-h-[52px] hover:bg-[var(--color-mint-start)]/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Globe size={18} className="text-[var(--color-text-secondary)]" />
              <span className="text-xs font-semibold text-[var(--color-text-primary)]">Language</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
              <span>{currentLangLabel}</span>
              <ChevronDown size={14} />
              <ChevronRight size={16} />
            </div>
          </button>

          {/* Notifications */}
          <div className="px-4 py-3 space-y-1">
            <div className="flex items-center justify-between min-h-[36px]">
              <div className="flex items-center gap-3">
                <Bell size={18} className="text-[var(--color-text-secondary)]" />
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">Notifications</span>
              </div>
              <Toggle
                checked={notifEnabled}
                onChange={handleToggleNotifications}
                ariaLabel="Toggle medication notifications"
              />
            </div>
            {osNotifDenied && (
              <p className="text-[10px] text-[var(--color-red)] pl-7">
                Browser notifications are blocked. Enable them in browser/app settings.
              </p>
            )}
          </div>

          {/* Privacy & Security */}
          <button
            type="button"
            onClick={() => { setConfirmDeleteAccount(false); setActiveSheet('privacy'); }}
            className="w-full flex items-center justify-between px-4 py-3.5 min-h-[52px] hover:bg-[var(--color-mint-start)]/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Shield size={18} className="text-[var(--color-text-secondary)]" />
              <span className="text-xs font-semibold text-[var(--color-text-primary)]">Privacy &amp; Security</span>
            </div>
            <ChevronRight size={16} className="text-[var(--color-text-secondary)]" />
          </button>

          {/* About Aarogya AI */}
          <button
            type="button"
            onClick={() => setActiveSheet('about')}
            className="w-full flex items-center justify-between px-4 py-3.5 min-h-[52px] hover:bg-[var(--color-mint-start)]/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Info size={18} className="text-[var(--color-text-secondary)]" />
              <span className="text-xs font-semibold text-[var(--color-text-primary)]">About Aarogya AI</span>
            </div>
            <ChevronRight size={16} className="text-[var(--color-text-secondary)]" />
          </button>

          {/* Help & Support */}
          <button
            type="button"
            onClick={() => setActiveSheet('help')}
            className="w-full flex items-center justify-between px-4 py-3.5 min-h-[52px] hover:bg-[var(--color-mint-start)]/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <HelpCircle size={18} className="text-[var(--color-text-secondary)]" />
              <span className="text-xs font-semibold text-[var(--color-text-primary)]">Help &amp; Support</span>
            </div>
            <ChevronRight size={16} className="text-[var(--color-text-secondary)]" />
          </button>

          {/* Logout (red icon and red text, no chevron) */}
          <button
            type="button"
            onClick={() => setActiveSheet('logout')}
            style={{ color: 'var(--color-red)' }}
            className="w-full flex items-center gap-3 px-4 py-3.5 min-h-[52px] hover:bg-[var(--color-red-bg)]/40 transition-colors cursor-pointer"
          >
            <LogOut size={18} />
            <span className="text-xs font-semibold">Logout</span>
          </button>
        </Card>
      </div>

      {/* Language Bottom Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'language'}
        onClose={() => setActiveSheet(null)}
        title="Select Language"
        subtitle="Changes app labels immediately"
      >
        <div className="space-y-2">
          {LANGUAGE_OPTIONS.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleSelectLanguage(lang.code)}
              style={i18n.language === lang.code ? { backgroundColor: 'var(--color-mint-start)' } : undefined}
              className="w-full text-left px-4 py-3 rounded-2xl text-xs font-semibold flex items-center justify-between border border-[var(--border)] cursor-pointer"
            >
              <span>{lang.label}</span>
              {i18n.language === lang.code && (
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-green-accent)]" />
              )}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Settings Bottom Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'settings'}
        onClose={() => setActiveSheet(null)}
        title="App Settings"
        subtitle="Display, time format & photo"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">24-Hour Time Format</span>
            <Toggle checked={use24Hour} onChange={() => toggle24Hour()} ariaLabel="Toggle 24-hour format" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">Theme</span>
            <div className="flex gap-1.5">
              {['system', 'light', 'dark'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTheme(m)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold capitalize border cursor-pointer ${
                    themeMode === m
                      ? 'bg-[var(--color-mint-start)] border-[var(--color-green-accent)] text-[var(--color-green-dark)]'
                      : 'border-[var(--border)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <PrimaryButton icon={Camera} onClick={() => { setActiveSheet(null); avatarInputRef.current?.click(); }}>
            Change Profile Photo
          </PrimaryButton>
        </div>
      </BottomSheet>

      {/* Health Journey Details Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'details'}
        onClose={() => setActiveSheet(null)}
        title="My Health Journey"
        subtitle="Profile biometrics & allergies"
      >
        <div className="space-y-2.5 text-xs">
          <div className="flex justify-between py-2 border-b border-[var(--border)]">
            <span className="text-[var(--color-text-secondary)]">Blood Group</span>
            <span className="font-semibold">{user.healthPassport?.bloodGroup || 'Not set'}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-[var(--border)]">
            <span className="text-[var(--color-text-secondary)]">Age / Weight / Height</span>
            <span className="font-semibold">
              {user.healthPassport?.age || '—'} yrs · {user.healthPassport?.weight || '—'} kg · {user.healthPassport?.height || '—'} cm
            </span>
          </div>
          <div className="flex justify-between py-2 border-b border-[var(--border)]">
            <span className="text-[var(--color-text-secondary)]">Known Allergies</span>
            <span className="font-semibold">{user.healthPassport?.allergies || 'None'}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[var(--color-text-secondary)]">Emergency Contact</span>
            <span className="font-semibold">{user.healthPassport?.emergencyContact?.phoneNumber || 'Not set'}</span>
          </div>
        </div>
      </BottomSheet>

      {/* Privacy & Security Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'privacy'}
        onClose={() => setActiveSheet(null)}
        title="Privacy & Security"
        subtitle="Password, consent & data controls"
      >
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => { setPwError(''); setActiveSheet('password'); }}
            className="w-full p-3.5 rounded-2xl border border-[var(--border)] flex items-center justify-between text-xs font-semibold cursor-pointer"
          >
            <span className="flex items-center gap-2"><Lock size={15} /> Change Password</span>
            <ChevronRight size={15} />
          </button>

          <button
            type="button"
            onClick={handleDownloadData}
            className="w-full p-3.5 rounded-2xl border border-[var(--border)] flex items-center justify-between text-xs font-semibold cursor-pointer"
          >
            <span className="flex items-center gap-2"><Download size={15} /> Download My Data (PDF)</span>
            <ChevronRight size={15} />
          </button>

          <div
            style={{ backgroundColor: 'var(--color-mint-start)' }}
            className="p-3 rounded-2xl text-[11px] text-[var(--color-text-secondary)] leading-relaxed"
          >
            Consent: Report uploads and ABHA syncing require explicit per-action confirmation. Grievance contact: grievance@aarogya-ai.example (DPDP Act 2023).
          </div>

          {!confirmDeleteAccount ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteAccount(true)}
              style={{ color: 'var(--color-red)' }}
              className="w-full py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 size={14} /> Delete My Account
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-[var(--color-red-bg)] text-xs text-[var(--color-red)] space-y-2">
              <p className="font-semibold">
                Account deletion endpoint is not available in the backend yet. Contact grievance@aarogya-ai.example for manual erasure.
              </p>
              <button
                type="button"
                onClick={() => setConfirmDeleteAccount(false)}
                className="text-xs font-bold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      </BottomSheet>

      {/* Change Password Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'password'}
        onClose={() => setActiveSheet(null)}
        title="Change Password"
        subtitle="Verify your current password"
      >
        <form onSubmit={handleChangePasswordSubmit} className="space-y-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            className="w-full border border-[var(--border)] rounded-2xl px-3.5 py-2.5 text-xs"
          />
          <input
            type="password"
            required
            placeholder="New password (min 6 chars)"
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            className="w-full border border-[var(--border)] rounded-2xl px-3.5 py-2.5 text-xs"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            className="w-full border border-[var(--border)] rounded-2xl px-3.5 py-2.5 text-xs"
          />
          {pwError && <p className="text-xs text-[var(--color-red)] font-medium">{pwError}</p>}
          <PrimaryButton type="submit" disabled={pwLoading}>
            {pwLoading ? 'Updating...' : 'Update Password'}
          </PrimaryButton>
        </form>
      </BottomSheet>

      {/* About Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'about'}
        onClose={() => setActiveSheet(null)}
        title="About Aarogya AI"
        subtitle="Your Smart Health Companion"
      >
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          Aarogya AI helps patients and caregivers decode prescriptions, review lab biomarkers, manage daily medication reminders, and check potential drug interactions. Informational support only — always consult a qualified healthcare professional.
        </p>
      </BottomSheet>

      {/* Help Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'help'}
        onClose={() => setActiveSheet(null)}
        title="Help & Support"
        subtitle="Guidance & medical emergencies"
      >
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          For urgent medical symptoms, call your local emergency services (112 in India). For technical support or data requests, email support@aarogya-ai.example.
        </p>
      </BottomSheet>

      {/* Logout Confirm Sheet */}
      <BottomSheet
        isOpen={activeSheet === 'logout'}
        onClose={() => setActiveSheet(null)}
        title="Confirm Logout"
        subtitle="You will be signed out on this device"
      >
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => setActiveSheet(null)}
            className="flex-1 btn-secondary text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleLogoutConfirm}
            style={{ backgroundColor: 'var(--color-red)' }}
            className="flex-1 min-h-[44px] rounded-2xl text-white text-xs font-semibold cursor-pointer"
          >
            Logout
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
