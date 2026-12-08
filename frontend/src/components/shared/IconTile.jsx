import React from 'react';

const TONE_MAP = {
  green: { bg: 'var(--color-mint-start)', fg: 'var(--color-green-accent)' },
  red: { bg: 'var(--color-red-bg)', fg: 'var(--color-red)' },
  blue: { bg: 'var(--color-blue-bg)', fg: 'var(--color-blue)' },
  purple: { bg: 'var(--color-purple-bg)', fg: 'var(--color-purple)' },
  orange: { bg: 'var(--color-orange-bg)', fg: 'var(--color-orange)' }
};

export default function IconTile({ icon: Icon, label, tone = 'green', onClick, className = '' }) {
  const palette = TONE_MAP[tone] || TONE_MAP.green;

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-card)'
      }}
      className={`p-3.5 flex flex-col items-center justify-center gap-2 min-h-[88px] text-center active:scale-95 transition-transform cursor-pointer ${className}`}
    >
      <div
        style={{ backgroundColor: palette.bg, color: palette.fg }}
        className="w-11 h-11 rounded-2xl flex items-center justify-center"
      >
        {Icon && <Icon size={20} />}
      </div>
      <span className="text-[11px] font-semibold text-[var(--color-text-primary)] leading-tight">
        {label}
      </span>
    </button>
  );
}
