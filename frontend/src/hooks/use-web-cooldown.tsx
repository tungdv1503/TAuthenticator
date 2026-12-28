import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const COOLDOWN_STORAGE_KEY = 'tauthenticator.web-cooldown-until.v1';
const DEFAULT_COOLDOWN_SECONDS = 15;

function readInitialNextAllowedAt(): number {
  try {
    const raw = window.sessionStorage.getItem(COOLDOWN_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > Date.now() ? parsed : 0;
  } catch {
    return 0;
  }
}

interface WebCooldownContextValue {
  cooldownSeconds: number;
  remainingSeconds: number;
  isCoolingDown: boolean;
  setCooldownSeconds: (seconds: number) => void;
  startCooldown: (nextAllowedAt?: number, retryAfterSeconds?: number) => void;
}

const WebCooldownContext = createContext<WebCooldownContextValue | null>(null);

export function WebCooldownProvider({ children }: { children: ReactNode }) {
  const [cooldownSeconds, setCooldownSeconds] = useState(DEFAULT_COOLDOWN_SECONDS);
  const [nextAllowedAt, setNextAllowedAt] = useState<number>(() =>
    readInitialNextAllowedAt(),
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  const startCooldown = useCallback(
    (serverNextAllowedAt?: number, retryAfterSeconds?: number) => {
      const now = Date.now();
      let target = now + cooldownSeconds * 1000;

      if (typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0) {
        target = now + retryAfterSeconds * 1000;
      } else if (typeof serverNextAllowedAt === 'number' && serverNextAllowedAt > now) {
        target = serverNextAllowedAt;
      }

      setNowMs(now);
      setNextAllowedAt(target);
      try {
        window.sessionStorage.setItem(COOLDOWN_STORAGE_KEY, String(target));
      } catch {
        // ignore storage errors
      }
    },
    [cooldownSeconds],
  );

  useEffect(() => {
    if (nextAllowedAt <= Date.now()) return;

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= nextAllowedAt) {
        setNextAllowedAt(0);
        try {
          window.sessionStorage.removeItem(COOLDOWN_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [nextAllowedAt]);

  const remainingSeconds =
    nextAllowedAt > nowMs ? Math.max(1, Math.ceil((nextAllowedAt - nowMs) / 1000)) : 0;

  const value = useMemo<WebCooldownContextValue>(
    () => ({
      cooldownSeconds,
      remainingSeconds,
      isCoolingDown: remainingSeconds > 0,
      setCooldownSeconds,
      startCooldown,
    }),
    [cooldownSeconds, remainingSeconds, startCooldown],
  );

  return (
    <WebCooldownContext.Provider value={value}>{children}</WebCooldownContext.Provider>
  );
}

export function useWebCooldown(): WebCooldownContextValue {
  const ctx = useContext(WebCooldownContext);
  if (!ctx) {
    throw new Error('useWebCooldown must be used within WebCooldownProvider.');
  }
  return ctx;
}
