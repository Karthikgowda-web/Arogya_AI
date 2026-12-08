import React from 'react';
import { Home, ScanLine, MessageSquare, History, User } from 'lucide-react';

const NAV_TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scan', label: 'Scan', icon: ScanLine },
  { id: 'chat', label: 'AI Chat', icon: MessageSquare },
  { id: 'history', label: 'History', icon: History },
  { id: 'profile', label: 'Profile', icon: User }
];

export default function BottomNav({ activeTab = 'home', onSelectTab }) {
  return (
    <nav
      aria-label="Primary Navigation"
      style={{
        backgroundColor: 'var(--color-surface)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)'
      }}
      className="border-t border-[var(--border)] shadow-[0_-4px_20px_rgba(16,90,60,0.06)] w-full"
    >
      <div className="h-[66px] px-2 flex items-center justify-around">
        {NAV_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab?.(id)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={`min-w-[54px] min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[var(--color-green-accent)] font-semibold'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-normal'
              }`}
            >
              <div
                style={isActive ? { backgroundColor: 'var(--color-mint-start)' } : undefined}
                className="p-1.5 rounded-xl transition-colors"
              >
                <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
              </div>
              <span className="text-[10px] leading-none whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
