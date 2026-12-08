import React from 'react';
import Card from './Card';

export default function Skeleton({ lines = 3, className = '' }) {
  return (
    <Card className={`p-5 space-y-3 ${className}`} aria-busy="true" aria-label="Loading">
      <div className="h-4 w-2/5 rounded-full skeleton-shimmer" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded-full skeleton-shimmer ${idx === lines - 1 ? 'w-3/5' : 'w-full'}`}
        />
      ))}
    </Card>
  );
}
