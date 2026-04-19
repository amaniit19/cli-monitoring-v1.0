'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export function useAutoRefresh(intervalMs: number, callback: () => void, enabled: boolean) {
  const [lastRefresh, setLastRefresh] = useState<number>(Date.now());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const callbackRef = useRef(callback);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  callbackRef.current = callback;

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try { await callbackRef.current(); } catch { /* silent */ }
    setLastRefresh(Date.now());
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    // Initial tick for lastRefresh timer
    const tickRef = setInterval(() => { /* tick for time display */ }, 1000);
    intervalRef.current = setInterval(() => {
      refresh();
    }, intervalMs);

    return () => {
      clearInterval(intervalRef.current!);
      clearInterval(tickRef);
    };
  }, [intervalMs, enabled, refresh]);

  const secondsAgo = Math.max(0, Math.floor((Date.now() - lastRefresh) / 1000));

  return { lastRefresh, isRefreshing, refresh, secondsAgo };
}
