import React, { useState, useEffect, useCallback } from 'react';
import {
  Pill,
  Plus,
  Trash2,
  BellRing,
  Check,
  Clock,
  SkipForward
} from 'lucide-react';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import { useApiQuery } from '../hooks/useApiQuery';
import { formatScheduledTimeDisplay } from '../utils/dateTime';
import {
  GreenHeader,
  Card,
  PrimaryButton,
  Toggle,
  SectionTitle,
  BottomSheet,
  Skeleton,
  EmptyState,
  ErrorState
} from './shared';
import { AlarmClockSvg } from './ui/Illustrations';

function addMinutesToHHmm(hhmm, minsToAdd) {
  const match = String(hhmm || '09:00').match(/^(\d{1,2}):(\d{2})$/);
  const baseH = match ? parseInt(match[1], 10) : 9;
  const baseM = match ? parseInt(match[2], 10) : 0;
  const total = (baseH * 60 + baseM + minsToAdd + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export default function MedsView({ onBack }) {
  const {
    activeProfileContext,
    use24Hour,
    showToast,
    triggerRefresh
  } = useAppContext();

  const storedUserStr = localStorage.getItem('aarogya_user');
  const storedUser = storedUserStr ? JSON.parse(storedUserStr) : null;
  const userId = storedUser ? (storedUser._id || storedUser.id) : null;
  const isDependent = activeProfileContext && userId && activeProfileContext._id !== userId;
  const depQuery = isDependent ? `?dependentId=${activeProfileContext._id}` : '';
  const hasToken = Boolean(localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken'));

  const {
    loading: remLoading,
    data: remindersData,
    error: remError,
    refetch: refetchReminders,
    setData: setRemindersData
  } = useApiQuery(`/reminders/today${depQuery}`, {
    enabled: hasToken,
    initialData: []
  });

  const { data: activeRxData } = useApiQuery(`/prescriptions/active${depQuery}`, {
    enabled: hasToken,
    initialData: []
  });

  const reminders = Array.isArray(remindersData) ? remindersData : [];
  const activeRxMeds = Array.isArray(activeRxData) ? activeRxData : [];
  const autofillNames = [...new Set([
    ...activeRxMeds.map(m => m.name),
    ...reminders.map(r => r.name)
  ].filter(Boolean))];

  const [showAll, setShowAll] = useState(false);

  // Notification permission state
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  // Add Reminder Sheet
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    dose: '',
    time: '20:00',
    repeat: 'daily',
    foodRelation: 'After Food',
    startDate: new Date().toISOString().split('T')[0],
    endDate: ''
  });
  const [isAdding, setIsAdding] = useState(false);

  // Edit / Action Sheet
  const [editTarget, setEditTarget] = useState(null);
  const [editTime, setEditTime] = useState('09:00');
  const [editScope, setEditScope] = useState('ongoing');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Request browser notification permission
  const requestNotifPermission = async () => {
    if (!('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
      if (res === 'granted') {
        showToast('Dose alert notifications enabled!', 'success');
      }
    } catch (err) {
      console.error('[MedsView] Notification permission error:', err);
    }
  };

  // Local foreground timer for active reminders (works across midnight)
  useEffect(() => {
    if (notifPermission !== 'granted' || reminders.length === 0) return;
    const timer = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      reminders.forEach(r => {
        const isEnabled = ['active', 'pending'].includes(String(r.status).toLowerCase());
        if (isEnabled && r.scheduledTime === hhmm && now.getSeconds() < 5) {
          try {
            new Notification(`Time for ${r.name}`, {
              body: `${r.dosage || 'As directed'} • ${formatScheduledTimeDisplay(r.scheduledTime, r.time, use24Hour)}`
            });
          } catch {
            // ignore notification errors in restricted contexts
          }
        }
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [notifPermission, reminders, use24Hour]);

  // Optimistic toggle on/off (active <-> taken/paused)
  const handleToggleReminder = async (rem) => {
    const isCurrentlyOn = ['active', 'pending'].includes(String(rem.status).toLowerCase());
    const nextStatus = isCurrentlyOn ? 'taken' : 'pending';
    const prev = [...reminders];

    setRemindersData(prev.map(r => (r.id === rem.id ? { ...r, status: nextStatus } : r)));

    try {
      await api.patch(`/reminders/${rem.id}/status`, {
        status: nextStatus === 'taken' ? 'Taken' : 'Pending'
      });
      showToast(
        nextStatus === 'taken' ? `${rem.name} marked as taken` : `${rem.name} reminder enabled`,
        'success'
      );
      triggerRefresh();
    } catch (err) {
      console.error('[MedsView] Toggle failed:', err);
      setRemindersData(prev);
      showToast(`Could not update ${rem.name}. Rolled back.`, 'error');
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.name.trim() || !addForm.time) return;
    setIsAdding(true);

    try {
      await api.post('/reminders/activate', {
        medicationName: addForm.dose
          ? `${addForm.name.trim()} ${addForm.dose.trim()}`
          : addForm.name.trim(),
        time: addForm.time,
        channels: { push: true, sms: false },
        ...(isDependent ? { dependentId: activeProfileContext._id } : {})
      });
      showToast(`Reminder added for ${addForm.name.trim()}`, 'success');
      setIsAddOpen(false);
      setAddForm({
        name: '',
        dose: '',
        time: '20:00',
        repeat: 'daily',
        foodRelation: 'After Food',
        startDate: new Date().toISOString().split('T')[0],
        endDate: ''
      });
      triggerRefresh();
    } catch (err) {
      console.error('[MedsView] Add reminder failed:', err);
      showToast(err.response?.data?.error || 'Failed to add reminder.', 'error');
    } finally {
      setIsAdding(false);
    }
  };

  const openEditSheet = (rem) => {
    setEditTarget(rem);
    setEditTime(rem.scheduledTime || '09:00');
    setEditScope(rem.rescheduleScope === 'today' ? 'today' : 'ongoing');
    setConfirmDelete(false);
  };

  const handleSaveReschedule = async (e) => {
    e.preventDefault();
    if (!editTarget || !editTime) return;
    setIsSavingEdit(true);
    try {
      const res = await api.patch(`/reminders/${editTarget.id}/reschedule`, {
        newTime: editTime,
        scope: editScope
      });
      if (res.data?.success) {
        const updated = res.data.data;
        setRemindersData(prev =>
          [...(Array.isArray(prev) ? prev : []).map(r => (r.id === updated.id ? updated : r))].sort((a, b) =>
            (a.scheduledTime || '').localeCompare(b.scheduledTime || '')
          )
        );
        showToast(`${updated.name} updated to ${updated.time}`, 'success');
        setEditTarget(null);
        triggerRefresh();
      }
    } catch (err) {
      console.error('[MedsView] Reschedule failed:', err);
      showToast(err.response?.data?.error || 'Failed to update reminder.', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleQuickAction = async (actionType) => {
    if (!editTarget) return;
    if (actionType === 'taken') {
      await handleToggleReminder({ ...editTarget, status: 'pending' });
      setEditTarget(null);
      return;
    }
    if (actionType === 'snooze') {
      const snoozedTime = addMinutesToHHmm(editTarget.scheduledTime, 10);
      setIsSavingEdit(true);
      try {
        await api.patch(`/reminders/${editTarget.id}/reschedule`, {
          newTime: snoozedTime,
          scope: 'today'
        });
        showToast(`${editTarget.name} snoozed 10 min`, 'success');
        setEditTarget(null);
        triggerRefresh();
      } catch {
        showToast('Could not snooze reminder.', 'error');
      } finally {
        setIsSavingEdit(false);
      }
      return;
    }
    if (actionType === 'skip') {
      setIsSavingEdit(true);
      try {
        await api.patch(`/reminders/${editTarget.id}/status`, { status: 'missed' });
        showToast(`${editTarget.name} skipped for today`, 'success');
        setEditTarget(null);
        triggerRefresh();
      } catch {
        showToast('Could not skip dose.', 'error');
      } finally {
        setIsSavingEdit(false);
      }
    }
  };

  const handleDeleteReminder = async () => {
    if (!editTarget) return;
    setIsSavingEdit(true);
    try {
      await api.delete(`/reminders/item/${editTarget.id}`);
      setRemindersData(prev => (Array.isArray(prev) ? prev : []).filter(r => r.id !== editTarget.id));
      showToast(`${editTarget.name} deleted`, 'success');
      setEditTarget(null);
      triggerRefresh();
    } catch (err) {
      console.error('[MedsView] Delete reminder failed:', err);
      showToast('Failed to delete reminder.', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const visibleReminders = showAll ? reminders : reminders.slice(0, 5);

  return (
    <div style={{ background: 'var(--gradient-mint)' }} className="min-h-full pb-10 relative">
      {/* Faint leaf decoration */}
      <svg
        viewBox="0 0 140 140"
        className="absolute top-28 right-0 w-32 h-32 opacity-[0.08] pointer-events-none"
        aria-hidden="true"
      >
        <path d="M130 10C75 18 30 60 22 115C77 107 122 65 130 10Z" fill="var(--color-green-accent)" />
      </svg>

      {/* Header */}
      <GreenHeader title="Medicine Reminder" onBack={onBack} />

      <div className="px-4 -mt-3 space-y-5 relative z-10">
        {/* Hero area: Alarm clock SVG + title + subtitle */}
        <div className="text-center space-y-1.5 pt-1">
          <AlarmClockSvg className="w-20 h-20 mx-auto" />
          <h2 className="text-[20px] font-bold text-[var(--color-text-primary)]">
            Never Miss Your Dose!
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Set reminders for your medicines
          </p>
        </div>

        {/* Notification Permission Pre-prompt / Denied guidance */}
        {notifPermission === 'default' && (
          <Card className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                style={{ backgroundColor: 'var(--color-blue-bg)', color: 'var(--color-blue)' }}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              >
                <BellRing size={17} />
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)] leading-snug">
                Allow notifications so alerts fire when it&apos;s time for your dose.
              </p>
            </div>
            <button
              type="button"
              onClick={requestNotifPermission}
              style={{ color: 'var(--color-green-accent)' }}
              className="text-xs font-semibold shrink-0 min-h-[36px] px-2 cursor-pointer"
            >
              Enable
            </button>
          </Card>
        )}

        {notifPermission === 'denied' && (
          <Card className="p-3.5">
            <p className="text-[11px] text-[var(--color-red)] font-medium leading-relaxed">
              Notifications are blocked. Open your browser or Android App Info → Notifications to enable dose alerts.
            </p>
          </Card>
        )}

        {/* Overlapping White Card: Your Reminders */}
        {remLoading ? (
          <Skeleton lines={4} />
        ) : remError ? (
          <ErrorState message={remError} onRetry={refetchReminders} />
        ) : reminders.length === 0 ? (
          <EmptyState
            icon={Pill}
            title="No reminders yet"
            description="Add a medicine reminder or scan a prescription to get started."
            actionLabel="+ Add Reminder"
            onAction={() => setIsAddOpen(true)}
          />
        ) : (
          <Card className="p-4 space-y-3">
            <SectionTitle
              title="Your Reminders"
              actionLabel={showAll ? 'Show Less' : 'View All →'}
              onAction={() => setShowAll(v => !v)}
            />

            <div className="divide-y divide-[var(--border)]">
              {visibleReminders.map((rem, idx) => {
                const isBlue = idx % 2 === 0;
                const pillBg = isBlue ? 'var(--color-blue-bg)' : 'var(--color-orange-bg)';
                const pillFg = isBlue ? 'var(--color-blue)' : 'var(--color-orange)';
                const isOn = ['active', 'pending'].includes(String(rem.status).toLowerCase());
                const timeDisplay = formatScheduledTimeDisplay(rem.scheduledTime, rem.time, use24Hour);

                return (
                  <div key={rem.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() => openEditSheet(rem)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div
                        style={{ backgroundColor: pillBg, color: pillFg }}
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                      >
                        <Pill size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[var(--color-text-primary)] truncate">
                          {rem.name}
                        </div>
                        <div className="text-[11px] text-[var(--color-text-secondary)] truncate mt-0.5">
                          {rem.dosage || 'As directed'} • {timeDisplay}
                        </div>
                      </div>
                    </button>

                    <Toggle
                      checked={isOn}
                      onChange={() => handleToggleReminder(rem)}
                      ariaLabel={`Toggle reminder for ${rem.name}`}
                    />
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Primary Button below: + Add Reminder */}
        <PrimaryButton icon={Plus} onClick={() => setIsAddOpen(true)}>
          Add Reminder
        </PrimaryButton>
      </div>

      {/* Add Reminder Bottom Sheet */}
      <BottomSheet
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Reminder"
        subtitle="Schedule a medication reminder"
      >
        <form onSubmit={handleAddSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
              Medicine Name
            </label>
            <input
              type="text"
              required
              list="arogya-meds-autofill"
              value={addForm.name}
              onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              placeholder="e.g. Paracetamol 500mg"
              className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3.5 py-2.5 text-xs text-[var(--color-text-primary)]"
            />
            <datalist id="arogya-meds-autofill">
              {autofillNames.map(n => <option key={n} value={n} />)}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                Dose / Strength
              </label>
              <input
                type="text"
                value={addForm.dose}
                onChange={(e) => setAddForm({ ...addForm, dose: e.target.value })}
                placeholder="e.g. 1 tablet"
                className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3.5 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                Time
              </label>
              <input
                type="time"
                required
                value={addForm.time}
                onChange={(e) => setAddForm({ ...addForm, time: e.target.value })}
                className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3.5 py-2.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                Repeat
              </label>
              <select
                value={addForm.repeat}
                onChange={(e) => setAddForm({ ...addForm, repeat: e.target.value })}
                className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3.5 py-2.5 text-xs"
              >
                <option value="daily">Daily</option>
                <option value="specific">Specific days</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                Food Relation
              </label>
              <select
                value={addForm.foodRelation}
                onChange={(e) => setAddForm({ ...addForm, foodRelation: e.target.value })}
                className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3.5 py-2.5 text-xs"
              >
                <option value="After Food">After Food</option>
                <option value="Before Food">Before Food</option>
                <option value="With Food">With Food</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={addForm.startDate}
                onChange={(e) => setAddForm({ ...addForm, startDate: e.target.value })}
                className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3.5 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                End Date
              </label>
              <input
                type="date"
                value={addForm.endDate}
                onChange={(e) => setAddForm({ ...addForm, endDate: e.target.value })}
                className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3.5 py-2.5 text-xs"
              />
            </div>
          </div>

          <PrimaryButton type="submit" disabled={isAdding}>
            {isAdding ? 'Saving...' : 'Save Reminder'}
          </PrimaryButton>
        </form>
      </BottomSheet>

      {/* Edit / Quick Actions / Delete Bottom Sheet */}
      <BottomSheet
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        title={editTarget?.name || 'Edit Reminder'}
        subtitle="Update schedule, log dose, or remove"
      >
        {editTarget && (
          <div className="space-y-4">
            {/* Alert Actions: Taken, Snooze 10 min, Skip */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickAction('taken')}
                style={{ backgroundColor: 'var(--color-mint-start)', color: 'var(--color-green-dark)' }}
                className="min-h-[44px] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check size={14} /> Taken
              </button>
              <button
                type="button"
                onClick={() => handleQuickAction('snooze')}
                style={{ backgroundColor: 'var(--color-blue-bg)', color: 'var(--color-blue)' }}
                className="min-h-[44px] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Clock size={14} /> Snooze 10m
              </button>
              <button
                type="button"
                onClick={() => handleQuickAction('skip')}
                style={{ backgroundColor: 'var(--color-orange-bg)', color: 'var(--color-orange)' }}
                className="min-h-[44px] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <SkipForward size={14} /> Skip
              </button>
            </div>

            <form onSubmit={handleSaveReschedule} className="space-y-3 pt-1 border-t border-[var(--border)]">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                    Dose Time
                  </label>
                  <input
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1">
                    Apply To
                  </label>
                  <select
                    value={editScope}
                    onChange={(e) => setEditScope(e.target.value)}
                    className="w-full border border-[var(--border)] bg-[var(--color-mint-end)] rounded-2xl px-3 py-2 text-xs font-semibold"
                  >
                    <option value="today">Today only</option>
                    <option value="ongoing">Ongoing schedule</option>
                  </select>
                </div>
              </div>
              <PrimaryButton type="submit" disabled={isSavingEdit}>
                {isSavingEdit ? 'Saving...' : 'Save Time'}
              </PrimaryButton>
            </form>

            {/* Delete with confirm step */}
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                style={{ color: 'var(--color-red)' }}
                className="w-full min-h-[44px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={14} /> Delete Reminder
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteReminder}
                  disabled={isSavingEdit}
                  style={{ backgroundColor: 'var(--color-red)' }}
                  className="flex-1 min-h-[44px] rounded-2xl text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
