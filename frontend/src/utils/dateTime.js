import { useState, useEffect } from 'react';

export function getDeviceTimeZone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
}

/**
 * Live clock hook updating every second, re-syncing on tab visibilitychange,
 * and cleaning up timers on unmount.
 */
export function useLiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const sync = () => setNow(new Date());
    const interval = setInterval(sync, 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        sync();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return now;
}

/**
 * Formats date and time e.g. "Sun, 6 Dec 2026 · 8:08 PM" (or 20:08 if use24Hour).
 */
export function formatHeaderDateTime(now, use24Hour = false) {
  const timeZone = getDeviceTimeZone();
  const datePart = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(now);

  const timePart = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: !use24Hour
  }).format(now);

  return `${datePart} · ${timePart}`;
}

/**
 * Returns greeting key based on local hour:
 * < 12 -> morning, 12..16 -> afternoon, >= 17 -> evening
 */
export function getTimeGreetingKey(now) {
  const hour = now.getHours();
  if (hour < 12) return 'dashboard.good_morning';
  if (hour < 17) return 'dashboard.good_afternoon';
  return 'dashboard.good_evening';
}

/**
 * Parses "HH:mm" into today's Date object and returns a live countdown string.
 */
export function getDoseCountdown(scheduledTimeHHmm, now) {
  if (!scheduledTimeHHmm || typeof scheduledTimeHHmm !== 'string') return '';
  const match = scheduledTimeHHmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return '';

  const targetHour = parseInt(match[1], 10);
  const targetMin = parseInt(match[2], 10);

  const target = new Date(now);
  target.setHours(targetHour, targetMin, 0, 0);

  const diffMs = target.getTime() - now.getTime();
  const absSec = Math.floor(Math.abs(diffMs) / 1000);

  if (absSec < 60 && diffMs >= -60000) {
    return 'due now';
  }

  const totalMins = Math.floor(absSec / 60);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;

  if (diffMs > 0) {
    if (hours > 0 && mins > 0) return `in ${hours}h ${mins}m`;
    if (hours > 0) return `in ${hours}h`;
    return `in ${mins}m`;
  } else {
    if (hours > 0 && mins > 0) return `overdue ${hours}h ${mins}m`;
    if (hours > 0) return `overdue ${hours}h`;
    return `overdue ${mins}m`;
  }
}

export function formatScheduledTimeDisplay(scheduledTimeHHmm, fallbackStr, use24Hour = false) {
  if (!scheduledTimeHHmm) return fallbackStr || '';
  const match = scheduledTimeHHmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallbackStr || scheduledTimeHHmm;

  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (use24Hour) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}
