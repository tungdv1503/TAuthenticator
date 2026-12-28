import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, fetchWebBatchTotp } from '../lib/api';
import type { BatchResultItem, TotpSettings } from '../types/totp';
import { useWebCooldown } from './use-web-cooldown';

export interface BatchInputEntry {
  id?: string;
  label?: string;
  input: string;
}

export interface LiveTotpError {
  message: string;
  code?: string;
  retryAfterSeconds?: number;
}

export interface LiveTotpState {
  results: BatchResultItem[];
  loading: boolean;
  error: LiveTotpError | null;
  nowMs: number;
  fetchNow: (entries: BatchInputEntry[], settings?: Partial<TotpSettings>) => Promise<void>;
  clearResults: () => void;
}

/**
 * Calls the tokenless Web UI endpoint (/api/web/totp/batch) on explicit user request
 * and respects the global 15-second cooldown. Automatically refreshes once a 30s TOTP
 * window expires (only if cooldown has elapsed).
 */
export function useLiveTotpBatch(): LiveTotpState {
  const { isCoolingDown, remainingSeconds, startCooldown } = useWebCooldown();
  const [results, setResults] = useState<BatchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LiveTotpError | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const requestIdRef = useRef(0);
  const isFetchingRef = useRef(false);
  const lastPayloadRef = useRef<{
    entries: BatchInputEntry[];
    settings?: Partial<TotpSettings>;
  } | null>(null);
  const isCoolingDownRef = useRef(isCoolingDown);
  isCoolingDownRef.current = isCoolingDown;

  const fetchNow = useCallback(
    async (entries: BatchInputEntry[], settings?: Partial<TotpSettings>) => {
      if (entries.length === 0) {
        requestIdRef.current += 1;
        lastPayloadRef.current = null;
        setResults([]);
        setError(null);
        setLoading(false);
        return;
      }

      if (isCoolingDownRef.current) {
        setError({
          code: 'WEB_COOLDOWN',
          message: `Please wait ${remainingSeconds}s before sending another request.`,
          retryAfterSeconds: remainingSeconds,
        });
        return;
      }

      lastPayloadRef.current = { entries, settings };
      const reqId = ++requestIdRef.current;
      isFetchingRef.current = true;
      setLoading(true);
      setError(null);

      try {
        const data = await fetchWebBatchTotp(entries, settings);
        if (reqId !== requestIdRef.current) return;

        startCooldown(data.nextAllowedAt);
        const offset = data.serverTime - Date.now();
        setServerOffsetMs(offset);
        setNowMs(Date.now() + offset);
        setResults(data.results);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        if (err instanceof ApiError) {
          if (err.code === 'WEB_COOLDOWN') {
            startCooldown(err.nextAllowedAt, err.retryAfterSeconds);
          }
          setError({
            message: err.message,
            code: err.code,
            retryAfterSeconds: err.retryAfterSeconds,
          });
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
    },
    [remainingSeconds, startCooldown],
  );

  const clearResults = useCallback(() => {
    requestIdRef.current += 1;
    lastPayloadRef.current = null;
    setResults([]);
    setError(null);
  }, []);

  // Tick live countdown and auto-refresh once the 30s TOTP window expires (if cooldown is over)
  useEffect(() => {
    if (results.length === 0) return;

    const earliestExpiry = results.reduce<number | null>((min, item) => {
      if (!item.ok) return min;
      return min === null ? item.expiresAt : Math.min(min, item.expiresAt);
    }, null);

    const interval = window.setInterval(() => {
      const syncedNow = Date.now() + serverOffsetMs;
      setNowMs(syncedNow);

      if (
        earliestExpiry !== null &&
        syncedNow >= earliestExpiry &&
        !isFetchingRef.current &&
        !isCoolingDownRef.current &&
        lastPayloadRef.current
      ) {
        void fetchNow(lastPayloadRef.current.entries, lastPayloadRef.current.settings);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [results, serverOffsetMs, fetchNow]);

  return {
    results,
    loading,
    error,
    nowMs,
    fetchNow,
    clearResults,
  };
}
