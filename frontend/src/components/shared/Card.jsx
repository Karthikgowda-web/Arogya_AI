import React from 'react';

export default function Card({ children, className = '', onClick, ...props }) {
  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-card)'
      }}
      className={`border border-[var(--border)] ${
        onClick ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
