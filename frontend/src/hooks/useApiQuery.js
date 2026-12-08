import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { useAppContext } from '../context/AppContext';

/**
 * Shared API query wrapper returning { loading, data, error, refetch, setData, isCachedOffline }.
 * - Re-syncs on refreshTick, window focus, visibilitychange, and 60s visible-tab polling.
 * - Caches last real response in localStorage for offline fallback (never invents data).
 */
export function useApiQuery(endpoint, { enabled = true, initialData = null, transform, pollMs = 60000 } = {}) {
  const { refreshTick, markSynced, isOnline } = useAppContext();
  const cacheKey = endpoint ? `aarogya_cache_${endpoint}` : null;

  const [data, setData] = useState(() => {
    if (!cacheKey) return initialData;
    try {
      const cached = localStorage.getItem(cacheKey);
      return cached ? JSON.parse(cached) : initialData;
    } catch {
      return initialData;
    }
  });
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);
  const [isCachedOffline, setIsCachedOffline] = useState(false);

  const fetchQuery = useCallback(async () => {
    if (!enabled || !endpoint) {
      setLoading(false);
      return;
    }

    if (!navigator.onLine) {
      setLoading(false);
      setIsCachedOffline(true);
      return;
    }

    setLoading(prev => (data === null || (Array.isArray(data) && data.length === 0) ? true : prev));
    setError(null);
    setIsCachedOffline(false);

    try {
      const response = await api.get(endpoint);
      const raw = response.data?.success !== undefined ? response.data.data : response.data;
      const finalVal = transform ? transform(raw) : raw;
      setData(finalVal);
      markSynced?.();
      if (cacheKey) {
        try {
          localStorage.setItem(cacheKey, JSON.stringify(finalVal));
        } catch {
          // ignore storage quota
        }
      }
    } catch (err) {
      console.error(`[useApiQuery] ${endpoint} failed:`, err);
      if (!navigator.onLine) {
        setIsCachedOffline(true);
      } else {
        setError(err.response?.data?.error || err.response?.data?.message || 'Request failed. Please retry.');
      }
    } finally {
      setLoading(false);
    }
  }, [endpoint, enabled, transform, cacheKey, markSynced]);

  useEffect(() => {
    fetchQuery();
  }, [fetchQuery, refreshTick, isOnline]);

  // Refetch on focus / visibility return + light 60s polling while visible
  useEffect(() => {
    if (!enabled || !endpoint) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchQuery();
    };
    const onFocus = () => fetchQuery();

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);

    const poll = pollMs > 0
      ? setInterval(() => {
          if (document.visibilityState === 'visible' && navigator.onLine) {
            fetchQuery();
          }
        }, pollMs)
      : null;

    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      if (poll) clearInterval(poll);
    };
  }, [enabled, endpoint, fetchQuery, pollMs]);

  return { loading, data, error, refetch: fetchQuery, setData, isCachedOffline };
}
