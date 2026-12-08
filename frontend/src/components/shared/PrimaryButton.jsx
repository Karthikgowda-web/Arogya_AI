import React from 'react';

export default function PrimaryButton({
  children,
  icon: Icon,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  ariaLabel
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      style={{
        background: 'var(--gradient-green)',
        borderRadius: 'var(--radius-button)',
        boxShadow: 'var(--shadow-card)'
      }}
      className={`w-full min-h-[48px] px-5 py-3 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${className}`}
    >
      {Icon && <Icon size={18} />}
      <span>{children}</span>
    </button>
  );
}
