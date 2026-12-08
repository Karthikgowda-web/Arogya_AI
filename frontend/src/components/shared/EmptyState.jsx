import React from 'react';
import Card from './Card';
import PrimaryButton from './PrimaryButton';

export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <Card className="p-7 text-center space-y-3">
      {Icon && (
        <div
          style={{ backgroundColor: 'var(--color-mint-start)', color: 'var(--color-green-accent)' }}
          className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
        >
          <Icon size={24} />
        </div>
      )}
      {title && <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{title}</h3>}
      {description && (
        <p className="text-xs text-[var(--color-text-secondary)] max-w-[260px] mx-auto leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="pt-1">
          <PrimaryButton onClick={onAction}>{actionLabel}</PrimaryButton>
        </div>
      )}
    </Card>
  );
}
