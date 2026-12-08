import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home as HomeIcon,
  History as HistoryIcon,
  ScanLine,
  MessageSquareHeart,
  UserCircle2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  X,
  ArrowLeft
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function WaveHeader({ title, onBack, rightSlot, children, className = '' }) {
  return (
    <header className={`relative bg-gradient-to-br from-[#0B4D32] to-[#14804F] text-white pt-4 pb-10 px-4 z-30 ${className}`}>
      <div className="relative z-10 flex items-center justify-between gap-2 min-h-[44px]">
        <div className="w-11 flex items-center justify-start">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-11 h-11 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft size={20} />
            </button>
          )}
        </div>
        {title && (
          <h1 className="font-display text-base font-bold tracking-tight text-center flex-1 truncate">
            {title}
          </h1>
        )}
        <div className="w-11 flex items-center justify-end">{rightSlot || null}</div>
      </div>
      {children && <div className="relative z-10 mt-2">{children}</div>}
      {/* Wavy bottom curve */}
      <svg
        viewBox="0 0 430 28"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-6 pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M0,12 C110,30 310,-4 430,16 L430,28 L0,28 Z"
          fill="var(--bg)"
        />
      </svg>
    </header>
  );
}

export function Card({ children, className = '', onClick, ...props }) {
  return (
    <div
      onClick={onClick}
      className={`arogya-card ${onClick ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Chip({ children, active = false, onClick, className = '', ariaLabel }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`arogya-chip min-h-[36px] px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
        active
          ? 'bg-[var(--mint)] text-[#0d3b33] shadow-sm'
          : 'bg-white/12 text-white border border-white/18 hover:bg-white/20'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`arogya-card p-5 space-y-3 ${className}`} aria-busy="true" aria-label="Loading content">
      <div className="h-4 w-2/5 rounded-full skeleton-shimmer" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded-full skeleton-shimmer ${idx === lines - 1 ? 'w-3/5' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="arogya-card p-6 text-center space-y-3 border-[var(--rose)]/30">
      <div className="w-12 h-12 rounded-2xl bg-[var(--rose)]/12 text-[var(--rose)] flex items-center justify-center mx-auto">
        <AlertCircle size={24} />
      </div>
      <p className="text-sm font-medium text-[var(--ink)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn-primary text-xs gap-1.5 mx-auto"
        >
          <RefreshCw size={14} />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, description, actionLabel, onAction }) {
  return (
    <div className="arogya-card p-7 text-center space-y-3">
      {icon && (
        <div className="w-14 h-14 rounded-2xl bg-[var(--c-primary-pale)] text-[var(--deep-green-mid)] dark:text-[var(--mint)] flex items-center justify-center mx-auto">
          {icon}
        </div>
      )}
      {title && <h3 className="text-base font-bold text-[var(--ink)]">{title}</h3>}
      {description && <p className="text-xs text-[var(--muted)] max-w-[260px] mx-auto leading-relaxed">{description}</p>}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-primary text-xs mx-auto mt-1">
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ToastContainer({ toasts = [], onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[150] w-[calc(100%-32px)] max-w-[398px] space-y-2 pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            className={`pointer-events-auto flex items-center justify-between gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold ${
              toast.type === 'error'
                ? 'bg-[var(--rose)] text-white border-white/20'
                : 'bg-[#0d3b33] text-white border-[#7fe0b8]/30'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {toast.type === 'error' ? (
                <AlertCircle size={16} className="shrink-0" />
              ) : (
                <CheckCircle2 size={16} className="text-[#7fe0b8] shrink-0" />
              )}
              <span className="truncate">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-full hover:bg-white/15 shrink-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function BottomSheet({ isOpen, onClose, title, subtitle, children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full max-w-[430px] bg-[var(--surface)] text-[var(--ink)] rounded-t-[30px] border-t border-[var(--border)] p-5 pt-3 shadow-2xl"
            style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="w-10 h-1 rounded-full bg-[var(--muted)]/30 mx-auto mb-4" />
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                {title && <h3 className="text-lg font-bold text-[var(--ink)]">{title}</h3>}
                {subtitle && <p className="text-xs text-[var(--muted)] mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
                className="w-11 h-11 rounded-full bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function FloatingDock({ activeTab, onSelectTab, onOpenScanSheet }) {
  const { t } = useTranslation();
  const navItems = [
    { id: 'home', label: t('nav.home', 'Home'), icon: HomeIcon },
    { id: 'scan-trigger', label: t('nav.scan', 'Scan'), icon: ScanLine, isScan: true },
    { id: 'ask-arogya', label: t('nav.assistant', 'AI Chat'), icon: MessageSquareHeart },
    { id: 'history', label: t('nav.history', 'History'), icon: HistoryIcon },
    { id: 'profile', label: t('nav.profile', 'Profile'), icon: UserCircle2 },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      className="absolute bottom-0 left-0 right-0 z-50 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] shadow-[0_-4px_20px_rgba(6,78,59,0.06)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="h-[66px] px-2 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.isScan
            ? activeTab === 'scan' || activeTab === 'blood-report'
            : activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => (item.isScan ? onOpenScanSheet() : onSelectTab(item.id))}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`min-w-[54px] min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-1 transition-all cursor-pointer ${
                isActive
                  ? 'text-[#087F5B] dark:text-[#34D399] font-bold'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition-colors ${
                  isActive ? 'bg-[#ECFDF5] dark:bg-[#087F5B]/25' : ''
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
              </div>
              <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
