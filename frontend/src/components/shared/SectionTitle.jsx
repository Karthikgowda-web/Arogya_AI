import React from 'react';

export default function SectionTitle({ title, actionLabel = 'View All →', onAction, className = '' }) {
  return (
    <div className={`flex items-center justify-between gap-2 ${className}`}>
      <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</h2>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="text-xs font-medium text-[var(--color-green-accent)] hover:underline min-h-[32px] px-1 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
