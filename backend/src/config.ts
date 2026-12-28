export type TrustProxySetting =
  | boolean
  | string
  | ((address: string, hop: number) => boolean);

export interface AppConfig {
  port: number;
  host: string;
  corsOrigin: string | boolean;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  webCooldownSeconds: number;
  trustProxy: TrustProxySetting;
  apiTokens: string[];
  allowUnauthenticated: boolean;
  isProduction: boolean;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseTrustProxy(value: string | undefined): TrustProxySetting {
  if (!value) return false;
  const cleaned = value.trim();
  const lower = cleaned.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false' || lower === '0') return false;
  if (/^\d+$/.test(cleaned)) {
    const maxHops = Number.parseInt(cleaned, 10);
    return (_address: string, hop: number) => hop <= maxHops;
  }
  return cleaned;
}

function parseApiTokens(singleToken?: string, multiTokens?: string): string[] {
  const combined = [singleToken ?? '', multiTokens ?? '']
    .join(',')
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token.length > 0);

  return Array.from(new Set(combined));
}

export function loadConfig(): AppConfig {
  const corsRaw = process.env.CORS_ORIGIN?.trim();
  let corsOrigin: string | boolean = true;
  if (corsRaw && corsRaw !== '*') {
    corsOrigin = corsRaw;
  }

  return {
    port: parsePositiveInt(process.env.PORT, 3001),
    host: process.env.HOST?.trim() || '127.0.0.1',
    corsOrigin,
    rateLimitMax: parsePositiveInt(process.env.RATE_LIMIT_MAX, 180),
    rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
    webCooldownSeconds: parsePositiveInt(process.env.WEB_COOLDOWN_SECONDS, 15),
    trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
    apiTokens: parseApiTokens(process.env.API_TOKEN, process.env.API_TOKENS),
    allowUnauthenticated: process.env.ALLOW_UNAUTHENTICATED?.trim().toLowerCase() === 'true',
    isProduction: process.env.NODE_ENV === 'production',
  };
}
