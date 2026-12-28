export interface AppConfig {
  port: number;
  host: string;
  corsOrigin: string | boolean;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  webCooldownSeconds: number;
  apiTokens: string[];
  allowUnauthenticated: boolean;
  isProduction: boolean;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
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
    apiTokens: parseApiTokens(process.env.API_TOKEN, process.env.API_TOKENS),
    allowUnauthenticated: process.env.ALLOW_UNAUTHENTICATED?.trim().toLowerCase() === 'true',
    isProduction: process.env.NODE_ENV === 'production',
  };
}
