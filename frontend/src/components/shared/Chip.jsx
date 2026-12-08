import React from 'react';

export default function Chip({
  children,
  active = false,
  onClick,
  className = '',
  ariaLabel
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      style={{ borderRadius: 'var(--radius-chip)' }}
      className={`min-h-[36px] px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium border transition-colors cursor-pointer ${
        active
          ? 'bg-[var(--color-mint-start)] text-[var(--color-green-dark)] border-[var(--color-green-accent)]'
          : 'bg-[var(--color-surface)] text-[var(--color-text-primary)] border-[var(--color-green-accent)]/30 hover:bg-[var(--color-mint-start)]'
      } ${className}`}
    >
      {children}
    </button>
  );
}
