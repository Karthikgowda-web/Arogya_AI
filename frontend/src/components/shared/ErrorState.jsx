import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Card from './Card';
import PrimaryButton from './PrimaryButton';

export default function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <Card className="p-6 text-center space-y-3">
      <div
        style={{ backgroundColor: 'var(--color-red-bg)', color: 'var(--color-red)' }}
        className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto"
      >
        <AlertCircle size={22} />
      </div>
      <p className="text-sm font-medium text-[var(--color-text-primary)]">{message}</p>
      {onRetry && (
        <PrimaryButton icon={RefreshCw} onClick={onRetry}>
          Retry
        </PrimaryButton>
      )}
    </Card>
  );
}
