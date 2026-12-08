import React from 'react';

export default function Toggle({ checked = false, onChange, ariaLabel = 'Toggle setting', disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      style={{
        backgroundColor: checked ? 'var(--color-green-accent)' : 'rgba(94, 114, 104, 0.25)'
      }}
      className="w-12 h-7 rounded-full p-1 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
    >
      <span
        className={`block w-5 h-5 rounded-full bg-[var(--color-surface)] shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
