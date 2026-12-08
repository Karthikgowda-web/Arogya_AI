import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [activeProfileContext, setActiveProfileContext] = useState(null);

  // Theme state: 'system' | 'light' | 'dark'
  const [themeMode, setThemeMode] = useState(() => {
    return localStorage.getItem('aarogya_theme') || 'system';
  });

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  // 12/24 hour clock preference
  const [use24Hour, setUse24Hour] = useState(() => {
    return localStorage.getItem('aarogya_24h') === 'true';
  });

  // Global refresh counter for cross-screen synchronization (Home, Meds, Profile, History)
  const [refreshTick, setRefreshTick] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Toast notifications
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-system');
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else if (themeMode === 'system') {
      root.classList.add('theme-system');
      if (systemDark) root.classList.add('dark');
    }
    localStorage.setItem('aarogya_theme', themeMode);
  }, [themeMode, systemDark]);

  const setTheme = useCallback(async (nextMode) => {
    setThemeMode(nextMode);
    localStorage.setItem('aarogya_theme', nextMode);
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token');
    if (token) {
      try {
        const darkBool = nextMode === 'dark' || (nextMode === 'system' && systemDark);
        await api.patch('/user/profile/update', { preferences: { darkMode: darkBool } });
      } catch {
        // Non-blocking preference sync
      }
    }
  }, [systemDark]);

  const toggleTheme = useCallback(() => {
    const next = isDark ? 'light' : 'dark';
    setTheme(next);
  }, [isDark, setTheme]);

  const toggle24Hour = useCallback((val) => {
    const next = typeof val === 'boolean' ? val : !use24Hour;
    setUse24Hour(next);
    localStorage.setItem('aarogya_24h', String(next));
  }, [use24Hour]);

  const switchActiveProfile = useCallback((profile) => {
    setActiveProfileContext(profile);
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTick(t => t + 1);
    setLastSyncedAt(new Date());
  }, []);

  const markSynced = useCallback(() => {
    setLastSyncedAt(new Date());
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <AppContext.Provider
      value={{
        activeProfileContext,
        switchActiveProfile,
        themeMode,
        isDark,
        setTheme,
        toggleTheme,
        use24Hour,
        toggle24Hour,
        refreshTick,
        triggerRefresh,
        lastSyncedAt,
        markSynced,
        isOnline,
        toasts,
        showToast,
        dismissToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
