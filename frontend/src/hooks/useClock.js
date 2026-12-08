import { useState, useEffect } from 'react';

export function resolveTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
}

export function getGreetingByTime(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function formatClockDate(date = new Date(), use24Hour = false) {
  const timeZone = resolveTimeZone();
  const dateStr = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);

  const timeStr = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: !use24Hour
  }).format(date);

  return { dateStr, timeStr, formatted: `${dateStr} · ${timeStr}`, timeZone };
}

/**
 * Live clock hook updating every minute (aligned to minute boundary)
 * and re-syncing immediately when the browser tab becomes visible.
 */
export function useClock(use24Hour = false) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const sync = () => setNow(new Date());
    const interval = setInterval(sync, 60000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return {
    now,
    greeting: getGreetingByTime(now),
    ...formatClockDate(now, use24Hour)
  };
}
