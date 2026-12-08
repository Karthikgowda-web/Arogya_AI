import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function CheckList({ items = [], className = '' }) {
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {items.map((item, idx) => (
        <li key={idx} className="flex items-start gap-2.5 text-xs font-medium text-[var(--color-text-primary)]">
          <CheckCircle2 size={16} className="text-[var(--color-green-accent)] shrink-0 mt-0.5" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
