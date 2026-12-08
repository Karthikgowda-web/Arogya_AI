import React, { useState } from 'react';
import { ScanLine, Activity, Bell, Pill, Shield, Inbox } from 'lucide-react';
import {
  GreenHeader,
  Card,
  PrimaryButton,
  Chip,
  Toggle,
  SectionTitle,
  CheckList,
  IconTile,
  BottomNav,
  BottomSheet,
  Toast,
  Skeleton,
  EmptyState,
  ErrorState,
  Avatar
} from './shared';
import { useClock } from '../hooks/useClock';

export default function ComponentGallery({ onBack }) {
  const { formatted, greeting, timeZone } = useClock();
  const [toggleOn, setToggleOn] = useState(true);
  const [activeChip, setActiveChip] = useState('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [navTab, setNavTab] = useState('home');
  const [toastMsg, setToastMsg] = useState('Action completed');

  return (
    <div style={{ background: 'var(--gradient-mint)' }} className="min-h-full pb-12">
      <GreenHeader
        title="Component Gallery"
        onBack={onBack}
        rightSlot={<Avatar name="Aarogya" size="sm" verified />}
      >
        <p className="text-xs text-white/85 text-center">
          {greeting} · {formatted} ({timeZone})
        </p>
      </GreenHeader>

      <div className="px-4 space-y-6 mt-2">
        {/* Card & Typography */}
        <section className="space-y-2.5">
          <SectionTitle title="Card & PrimaryButton" actionLabel="View All →" onAction={() => {}} />
          <Card className="p-4 space-y-3">
            <p className="text-xs text-[var(--color-text-secondary)]">
              Surface card using design tokens (radius 22px, soft green shadow).
            </p>
            <PrimaryButton icon={ScanLine} onClick={() => setSheetOpen(true)}>
              Open BottomSheet
            </PrimaryButton>
          </Card>
        </section>

        {/* Chips & Toggle */}
        <section className="space-y-2.5">
          <SectionTitle title="Chips & Toggle" />
          <Card className="p-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex gap-2">
              {['all', 'active', 'done'].map((id) => (
                <Chip key={id} active={activeChip === id} onClick={() => setActiveChip(id)}>
                  {id.toUpperCase()}
                </Chip>
              ))}
            </div>
            <Toggle checked={toggleOn} onChange={setToggleOn} ariaLabel="Sample toggle" />
          </Card>
        </section>

        {/* IconTile */}
        <section className="space-y-2.5">
          <SectionTitle title="IconTile Accents" />
          <div className="grid grid-cols-4 gap-2">
            <IconTile icon={ScanLine} label="Green" tone="green" />
            <IconTile icon={Activity} label="Red" tone="red" />
            <IconTile icon={Bell} label="Blue" tone="blue" />
            <IconTile icon={Shield} label="Purple" tone="purple" />
          </div>
        </section>

        {/* CheckList */}
        <section className="space-y-2.5">
          <SectionTitle title="CheckList" />
          <Card className="p-4">
            <CheckList
              items={[
                'Tokenized color palette',
                'Mobile-first 430px shell',
                'Accessible 44px touch targets'
              ]}
            />
          </Card>
        </section>

        {/* Avatar */}
        <section className="space-y-2.5">
          <SectionTitle title="Avatar Sizes" />
          <Card className="p-4 flex items-center gap-4">
            <Avatar name="Arogya User" size="sm" />
            <Avatar name="Arogya User" size="md" verified />
            <Avatar name="Arogya User" size="lg" verified />
          </Card>
        </section>

        {/* Toast */}
        <section className="space-y-2.5">
          <SectionTitle title="Toast" />
          <Toast message={toastMsg} type="success" onDismiss={() => setToastMsg('')} />
          <Toast message="Sample error state toast" type="error" />
        </section>

        {/* Skeleton, EmptyState, ErrorState */}
        <section className="space-y-2.5">
          <SectionTitle title="Loading, Empty & Error States" />
          <Skeleton lines={3} />
          <EmptyState
            icon={Inbox}
            title="Empty State"
            description="Shown when a user has no records yet."
            actionLabel="Primary Action"
            onAction={() => {}}
          />
          <ErrorState message="Unable to reach endpoint." onRetry={() => {}} />
        </section>

        {/* BottomNav preview */}
        <section className="space-y-2.5">
          <SectionTitle title="BottomNav (5 Tabs)" />
          <Card className="overflow-hidden">
            <BottomNav activeTab={navTab} onSelectTab={setNavTab} />
          </Card>
        </section>
      </div>

      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Shared BottomSheet"
        subtitle="Tokenized slide-up sheet component"
      >
        <div className="space-y-3">
          <CheckList items={['Keyboard Escape close', 'Backdrop click close', 'Safe-area bottom inset']} />
          <PrimaryButton icon={Pill} onClick={() => setSheetOpen(false)}>
            Close Sheet
          </PrimaryButton>
        </div>
      </BottomSheet>
    </div>
  );
}
