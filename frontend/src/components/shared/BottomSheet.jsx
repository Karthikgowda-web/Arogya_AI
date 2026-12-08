import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export default function BottomSheet({ isOpen, onClose, title, subtitle, children }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            style={{
              backgroundColor: 'var(--color-surface)',
              color: 'var(--color-text-primary)',
              borderTopLeftRadius: 'var(--radius-card-lg)',
              borderTopRightRadius: 'var(--radius-card-lg)',
              paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))'
            }}
            className="relative w-full max-w-[430px] p-5 pt-3 shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-[var(--color-text-secondary)]/25 mx-auto mb-4" />
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                {title && <h3 className="text-base font-semibold">{title}</h3>}
                {subtitle && <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
                style={{ backgroundColor: 'var(--color-mint-start)' }}
                className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--color-text-primary)] cursor-pointer"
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
