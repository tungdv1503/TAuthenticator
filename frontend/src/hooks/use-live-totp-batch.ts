import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, fetchBatchTotp } from '../lib/api';
import type { BatchResultItem, TotpSettings } from '../types/totp';

export interface BatchInputEntry {
  id?: string;
  label?: string;
  input: string;
}

export interface LiveTotpError {
  message: string;
  code?: string;
}

export interface LiveTotpState {
  results: BatchResultItem[];
  loading: boolean;
  error: LiveTotpError | null;
  nowMs: number;
  refresh: () => void;
}

/**
 * Fetches TOTP codes from the stateless backend API and auto-refreshes
 * seamlessly whenever any token crosses its expiresAt boundary.
 */
export function useLiveTotpBatch(
  entries: BatchInputEntry[],
  settings?: Partial<TotpSettings>,
  authRevision = 0,
): LiveTotpState {
  const [results, setResults] = useState<BatchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LiveTotpError | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const requestIdRef = useRef(0);
  const isFetchingRef = useRef(false);

  const serializedEntries = useMemo(() => JSON.stringify(entries), [entries]);
  const serializedSettings = useMemo(() => JSON.stringify(settings ?? {}), [settings]);

  const runFetch = useCallback(async () => {
    const parsedEntries: BatchInputEntry[] = JSON.parse(serializedEntries);
    const parsedSettings: Partial<TotpSettings> = JSON.parse(serializedSettings);

    if (parsedEntries.length === 0) {
      requestIdRef.current += 1;
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    isFetchingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const data = await fetchBatchTotp(parsedEntries, parsedSettings);
      if (reqId !== requestIdRef.current) return;

      const offset = data.serverTime - Date.now();
      setServerOffsetMs(offset);
      setNowMs(Date.now() + offset);
      setResults(data.results);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      if (err instanceof ApiError) {
        setError({ message: err.message, code: err.code });
      } else {
        setError({
          message: err instanceof Error ? err.message : 'Unable to reach TOTP API.',
        });
      }
    } finally {
      if (reqId === requestIdRef.current) {
        isFetchingRef.current = false;
        setLoading(false);
      }
    }
  }, [serializedEntries, serializedSettings]);

  // Debounce input edits slightly so typing doesn't spam the API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void runFetch();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [runFetch, authRevision]);

  // Smooth clock ticker + automatic boundary refresh
  useEffect(() => {
    if (results.length === 0) return;

    const earliestExpiry = results.reduce<number | null>((min, item) => {
      if (!item.ok) return min;
      return min === null ? item.expiresAt : Math.min(min, item.expiresAt);
    }, null);

    const interval = window.setInterval(() => {
      const syncedNow = Date.now() + serverOffsetMs;
      setNowMs(syncedNow);

      if (earliestExpiry !== null && syncedNow >= earliestExpiry && !isFetchingRef.current) {
        void runFetch();
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [results, serverOffsetMs, runFetch]);

  return {
    results,
    loading,
    error,
    nowMs,
    refresh: () => {
      void runFetch();
    },
  };
}
