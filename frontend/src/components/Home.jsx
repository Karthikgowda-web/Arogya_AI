import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  ScanLine,
  Droplets,
  Footprints,
  Moon,
  Heart,
  ShieldCheck,
  MessageSquare,
  ArrowRight,
  Mic
} from 'lucide-react';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import { useClock } from '../hooks/useClock';
import { useApiQuery } from '../hooks/useApiQuery';
import {
  Card,
  Avatar,
  SectionTitle,
  IconTile,
  Skeleton,
  ErrorState
} from './shared';
import { BrandLogoSvg, AnatomyHologramSvg } from './ui/Illustrations';

const AnimatedHealthGauge = ({ score }) => {
  const hasScore = score !== null && score !== undefined;
  const target = hasScore ? Math.max(0, Math.min(100, score)) : 0;
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    if (!hasScore) {
      setDisplayScore(0);
      return;
    }
    let cur = 0;
    const step = Math.max(1, Math.ceil(target / 28));
    const timer = setInterval(() => {
      cur = Math.min(cur + step, target);
      setDisplayScore(cur);
      if (cur >= target) clearInterval(timer);
    }, 22);
    return () => clearInterval(timer);
  }, [target, hasScore]);

  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ - (displayScore / 100) * circ;

  return (
    <div
      className="w-[88px] h-[88px] relative shrink-0"
      role="img"
      aria-label={hasScore ? `Health score ${target} out of 100` : 'Health score not yet calculated'}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 84 84">
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="var(--color-mint-start)"
          strokeWidth="7"
        />
        {hasScore && (
          <motion.circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="var(--color-green-accent)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {hasScore ? (
          <>
            <span className="text-[22px] font-bold leading-none text-[var(--color-text-primary)]">
              {displayScore}
            </span>
            <span className="text-[10px] font-medium text-[var(--color-text-secondary)] mt-0.5">
              /100
            </span>
          </>
        ) : (
          <span className="text-[10px] font-semibold text-[var(--color-green-accent)] px-1 leading-tight">
            No data
          </span>
        )}
      </div>
    </div>
  );
};

export default function Home({ setActiveTab, user }) {
  const {
    activeProfileContext,
    use24Hour,
    showToast,
    lastSyncedAt,
    isOnline
  } = useAppContext();

  const { greeting, formatted: liveDateTime } = useClock(use24Hour);
  const currentProfile = activeProfileContext || user;

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const userId = user?._id || user?.id;
  const isDependent = activeProfileContext && userId && activeProfileContext._id !== userId;
  const remindersEndpoint = isDependent
    ? `/reminders/today?dependentId=${activeProfileContext._id}`
    : '/reminders/today';
  const notifsEndpoint = isDependent
    ? `/notifications?profileId=${activeProfileContext._id}`
    : '/notifications';

  const {
    loading: remindersLoading,
    data: remindersData,
    error: remindersError,
    refetch: refetchReminders,
    isCachedOffline
  } = useApiQuery(remindersEndpoint, {
    enabled: Boolean(localStorage.getItem('aarogya_token') || localStorage.getItem('token')),
    initialData: []
  });

  const {
    data: notificationsData,
    setData: setNotificationsData
  } = useApiQuery(notifsEndpoint, {
    enabled: Boolean(localStorage.getItem('aarogya_token') || localStorage.getItem('token')),
    initialData: []
  });

  const notifications = Array.isArray(notificationsData) ? notificationsData : [];
  const unreadCount = notifications.filter(n => !n.isRead).length;
  const meds = Array.isArray(remindersData) ? remindersData : [];

  // Show Health Score ONLY if backend returns an explicit healthScore field
  const backendScore = typeof currentProfile?.healthScore === 'number' ? currentProfile.healthScore : null;
  const healthScore = backendScore;

  const getScoreStatus = (score) => {
    if (score === null) return { title: 'Not enough data', sub: 'Add vitals or doses' };
    if (score >= 80) return { title: 'Excellent Health!', sub: 'Keep maintaining it' };
    if (score >= 50) return { title: 'Good Health', sub: 'Stay consistent daily' };
    return { title: 'Needs Attention', sub: 'Update vitals & doses' };
  };

  const scoreStatus = getScoreStatus(healthScore);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    const onEscape = (e) => {
      if (e.key === 'Escape') setIsNotifOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEscape);
    };
  }, []);

  const handleMarkNotifRead = async (notif) => {
    if (notif.isRead || !notif._id) return;
    setNotificationsData(prev =>
      (Array.isArray(prev) ? prev : []).map(n => (n._id === notif._id ? { ...n, isRead: true } : n))
    );
    try {
      await api.put(`/notifications/${notif._id}/read`);
    } catch (err) {
      console.error('Mark notification read failed:', err);
    }
  };

  const handleMissingMetricTap = (metricName) => {
    showToast(`${metricName} tracking endpoint is not connected yet.`, 'error');
  };

  return (
    <div style={{ background: 'var(--gradient-mint)' }} className="min-h-full pb-8">
      {/* 1. Header on Dark Green Gradient + Wavy Bottom Curve */}
      <header
        style={{ background: 'var(--gradient-green)' }}
        className="relative text-white px-4 pt-4 pb-11 z-30"
      >
        {/* Top Brand + Bell + Avatar */}
        <div className="flex items-center justify-between gap-2 mb-4 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogoSvg className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <div className="text-[16px] font-bold leading-tight truncate">Aarogya AI</div>
              <div className="text-[11px] text-white/80 font-normal truncate">
                Your Smart Health Companion
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setIsNotifOpen(v => !v)}
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                className="w-11 h-11 rounded-full hover:bg-white/10 flex items-center justify-center relative transition-colors cursor-pointer"
              >
                <Bell size={20} className="text-white" />
                {unreadCount > 0 && (
                  <span
                    style={{
                      backgroundColor: 'var(--color-green-accent)',
                      borderColor: 'var(--color-green-dark)'
                    }}
                    className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full border-2"
                  />
                )}
              </button>

              {isNotifOpen && (
                <Card className="absolute right-0 mt-2 w-72 p-4 z-50 text-[var(--color-text-primary)]">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 mb-2">
                    <h4 className="font-semibold text-sm">Notifications</h4>
                    {unreadCount > 0 && (
                      <span
                        style={{ backgroundColor: 'var(--color-mint-start)', color: 'var(--color-green-dark)' }}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      >
                        {unreadCount} New
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.slice(0, 8).map((notif, idx) => (
                        <button
                          key={notif._id || idx}
                          type="button"
                          onClick={() => handleMarkNotifRead(notif)}
                          style={!notif.isRead ? { backgroundColor: 'var(--color-mint-start)' } : undefined}
                          className={`w-full text-left p-2.5 rounded-xl transition-colors cursor-pointer ${
                            notif.isRead ? 'opacity-65' : ''
                          }`}
                        >
                          <div className="text-xs font-semibold">{notif.title || 'Health Alert'}</div>
                          <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                            {notif.message || notif.body || ''}
                          </p>
                        </button>
                      ))
                    ) : (
                      <p className="text-xs text-[var(--color-text-secondary)] text-center py-4">
                        No notifications yet
                      </p>
                    )}
                  </div>
                </Card>
              )}
            </div>

            {/* Avatar Shortcut -> /profile */}
            <button
              type="button"
              onClick={() => setActiveTab?.('profile')}
              aria-label="Open profile"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer"
            >
              <Avatar name={currentProfile?.name || ''} size="sm" />
            </button>
          </div>
        </div>

        {/* 2. Hero Greeting + Live Date/Time + Anatomy Hologram */}
        <div className="flex items-center justify-between gap-2 relative z-10">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-white/90">{greeting},</div>
            <h1 className="text-[22px] font-bold leading-tight truncate mt-0.5">
              {currentProfile?.name || 'Welcome'} 👋
            </h1>
            <p className="text-[11px] text-white/80 leading-snug mt-1">
              Take care of your health, it&apos;s your greatest asset!
            </p>
            <p className="text-[10px] text-white/75 font-medium mt-1.5" aria-live="off">
              {liveDateTime}
            </p>
          </div>
          <AnatomyHologramSvg className="w-24 h-28 shrink-0 -mr-1" />
        </div>

        {/* Wavy bottom curve */}
        <svg
          viewBox="0 0 430 28"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 right-0 w-full h-6 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M0,12 C110,30 310,-4 430,16 L430,28 L0,28 Z" fill="var(--color-mint-start)" />
        </svg>
      </header>

      <div className="px-4 -mt-6 relative z-20 space-y-5">
        {/* 3. Overlapping Health Score Card (4 states, 24px overlap so title is never clipped) */}
        {remindersLoading ? (
          <Skeleton lines={3} />
        ) : remindersError ? (
          <ErrorState message={remindersError} onRetry={refetchReminders} />
        ) : (
          <Card className="p-4 pt-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="text-xs font-semibold text-[var(--color-text-primary)]">
                Health Score
              </div>
              <span className="text-[10px] text-[var(--color-text-secondary)]">
                {!isOnline || isCachedOffline
                  ? 'Offline · Cached'
                  : lastSyncedAt
                    ? `Updated ${lastSyncedAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: !use24Hour })}`
                    : ''}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {/* Left: Circular Gauge + Status */}
              <div className="flex flex-col items-center text-center flex-1">
                <div className="relative">
                  <AnimatedHealthGauge score={healthScore} />
                  {healthScore !== null && (
                    <Heart
                      size={12}
                      fill="var(--color-green-accent)"
                      className="text-[var(--color-green-accent)] absolute bottom-1.5 right-1.5"
                    />
                  )}
                </div>
                <div className="text-xs font-bold text-[var(--color-text-primary)] mt-1.5">
                  {scoreStatus.title}
                </div>
                <div className="text-[10px] text-[var(--color-text-secondary)] flex items-center gap-1 mt-0.5">
                  <span>{scoreStatus.sub}</span>
                  {healthScore !== null && (
                    <Heart size={10} fill="var(--color-green-accent)" className="text-[var(--color-green-accent)]" />
                  )}
                </div>
              </div>

              {/* Thin Vertical Divider */}
              <div className="w-px self-stretch bg-[var(--border)]" />

              {/* Right: Steps / Water / Sleep (tappable "Add" empty state — no backend endpoint) */}
              <div className="flex-1 space-y-2.5 pl-1">
                {[
                  {
                    label: 'Steps',
                    icon: Footprints,
                    color: 'var(--color-green-accent)',
                    bg: 'var(--color-mint-start)'
                  },
                  {
                    label: 'Water',
                    icon: Droplets,
                    color: 'var(--color-blue)',
                    bg: 'var(--color-blue-bg)'
                  },
                  {
                    label: 'Sleep',
                    icon: Moon,
                    color: 'var(--color-text-primary)',
                    bg: 'var(--color-purple-bg)'
                  }
                ].map(({ label, icon: Icon, color, bg }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleMissingMetricTap(label)}
                    className="w-full flex items-center justify-between gap-2 text-left min-h-[32px] cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: bg, color }}
                        className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                      >
                        <Icon size={14} />
                      </span>
                      <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                        {label}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[var(--color-green-accent)]">
                      + Add
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* 4. Quick Actions */}
        <section className="space-y-2.5">
          <SectionTitle
            title="Quick Actions"
            actionLabel="View All →"
            onAction={() => setActiveTab?.('meds')}
          />
          <div className="grid grid-cols-3 gap-2.5">
            <IconTile
              icon={ScanLine}
              label="Scan Prescription"
              tone="green"
              onClick={() => setActiveTab?.('scan')}
            />
            <IconTile
              icon={Droplets}
              label="Blood Report Analysis"
              tone="red"
              onClick={() => setActiveTab?.('blood-report')}
            />
            <IconTile
              icon={Bell}
              label="Medicine Reminder"
              tone="blue"
              onClick={() => setActiveTab?.('meds')}
            />
          </div>
        </section>

        {/* 5. AI Health Assistant Banner */}
        <button
          type="button"
          onClick={() => setActiveTab?.('ask-arogya')}
          style={{
            background: 'var(--gradient-green)',
            borderRadius: 'var(--radius-card-lg)',
            boxShadow: 'var(--shadow-card)'
          }}
          className="w-full p-4 text-white flex items-center justify-between gap-3 text-left relative overflow-hidden active:scale-[0.99] transition-transform cursor-pointer"
        >
          {/* Faint waveform bars */}
          <div className="absolute right-14 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-15 pointer-events-none">
            {[14, 24, 18, 28, 12, 22, 16].map((h, i) => (
              <span key={i} style={{ height: `${h}px` }} className="w-1 rounded-full bg-white" />
            ))}
          </div>

          <div className="flex items-center gap-3 min-w-0 relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <div className="relative">
                <ShieldCheck size={22} className="text-white" />
                <MessageSquare size={10} className="text-[var(--color-green-dark)] fill-white absolute bottom-0 right-0" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold leading-tight">AI Health Assistant</div>
              <div className="text-[11px] text-white/80 truncate mt-0.5">
                Ask anything about your health...
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative z-10">
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab?.('voice');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  setActiveTab?.('voice');
                }
              }}
              aria-label="Open Voice Assistant"
              style={{
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-green-dark)'
              }}
              className="w-11 h-11 rounded-full flex items-center justify-center shadow-md active:scale-95 transition-transform cursor-pointer"
            >
              <Mic size={20} />
            </span>
            <span className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
              <ArrowRight size={18} />
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
