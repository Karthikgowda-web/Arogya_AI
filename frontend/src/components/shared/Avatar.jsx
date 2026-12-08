import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function Avatar({ name = '', src = '', size = 'md', verified = false, className = '' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const sizeClass =
    size === 'lg' ? 'w-16 h-16 text-lg' : size === 'sm' ? 'w-9 h-9 text-xs' : 'w-11 h-11 text-sm';

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        style={{
          borderColor: 'var(--color-green-accent)',
          backgroundColor: 'var(--color-mint-start)',
          color: 'var(--color-green-dark)'
        }}
        className={`${sizeClass} rounded-full border-2 flex items-center justify-center font-semibold overflow-hidden`}
      >
        {src ? (
          <img src={src} alt={name || 'User avatar'} className="w-full h-full object-cover" />
        ) : (
          <span>{initials || 'U'}</span>
        )}
      </div>
      {verified && (
        <span
          style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-green-accent)' }}
          className="absolute -bottom-0.5 -right-0.5 rounded-full p-0.5 shadow-xs"
          aria-label="Verified"
        >
          <CheckCircle2 size={14} />
        </span>
      )}
    </div>
  );
}
