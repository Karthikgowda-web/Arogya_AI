import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onDismiss }) {
  if (!message) return null;
  const isError = type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        backgroundColor: isError ? 'var(--color-red)' : 'var(--color-green-dark)',
        borderRadius: 'var(--radius-button)',
        boxShadow: 'var(--shadow-card)'
      }}
      className="flex items-center justify-between gap-2.5 px-4 py-3 text-white text-xs font-medium"
    >
      <div className="flex items-center gap-2 min-w-0">
        {isError ? (
          <AlertCircle size={16} className="shrink-0" />
        ) : (
          <CheckCircle2 size={16} className="text-[var(--color-green-accent)] shrink-0" />
        )}
        <span className="truncate">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss toast"
          className="p-1 rounded-full hover:bg-white/15 shrink-0 cursor-pointer"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
