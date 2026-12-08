import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function GreenHeader({ title, onBack, rightSlot, children, className = '' }) {
  return (
    <header
      className={`relative text-white pt-4 pb-10 px-4 z-30 ${className}`}
      style={{ background: 'var(--gradient-green)' }}
    >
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
          <h1 className="text-base font-semibold tracking-tight text-center flex-1 truncate">
            {title}
          </h1>
        )}
        <div className="w-11 flex items-center justify-end">{rightSlot || null}</div>
      </div>

      {children && <div className="relative z-10 mt-2">{children}</div>}

      <svg
        viewBox="0 0 430 28"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-6 pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M0,12 C110,30 310,-4 430,16 L430,28 L0,28 Z"
          fill="var(--color-mint-end)"
        />
      </svg>
    </header>
  );
}
