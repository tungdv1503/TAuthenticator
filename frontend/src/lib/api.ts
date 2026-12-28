import type {
  BatchResponse,
  TotpSettings,
  VerifyResponse,
} from '../types/totp';

export interface HealthResponse {
  status: string;
  service: string;
  stateless: boolean;
  authRequired: boolean;
  webCooldownSeconds: number;
  serverTime: number;
  uptimeSeconds: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds?: number;
  readonly nextAllowedAt?: number;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    extras?: { retryAfterSeconds?: number; nextAllowedAt?: number },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = extras?.retryAfterSeconds;
    this.nextAllowedAt = extras?.nextAllowedAt;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const retryHeader = response.headers.get('retry-after');
    const retryAfterSeconds =
      typeof payload.retryAfterSeconds === 'number'
        ? payload.retryAfterSeconds
        : retryHeader
          ? Number.parseInt(retryHeader, 10)
          : undefined;

    throw new ApiError(
      payload.error || `Request failed with status ${response.status}`,
      response.status,
      payload.code || 'HTTP_ERROR',
      {
        retryAfterSeconds: Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined,
        nextAllowedAt:
          typeof payload.nextAllowedAt === 'number' ? payload.nextAllowedAt : undefined,
      },
    );
  }

  return payload as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health', { method: 'GET' });
}

/**
 * Web UI batch endpoint — requires no API_TOKEN, enforced by server-side 15s cooldown.
 */
export function fetchWebBatchTotp(
  items: Array<string | { id?: string; label?: string; input: string }>,
  settings?: Partial<TotpSettings>,
): Promise<BatchResponse> {
  return requestJson<BatchResponse>('/api/web/totp/batch', {
    method: 'POST',
    headers: { 'X-TAuth-Web': '1' },
    body: JSON.stringify({
      items,
      ...settings,
    }),
  });
}

/**
 * Web UI verify endpoint — requires no API_TOKEN, enforced by server-side 15s cooldown.
 */
export function verifyWebTotpCode(params: {
  input: string;
  token: string;
  window: number;
  digits?: number;
  period?: number;
  algorithm?: string;
}): Promise<VerifyResponse> {
  return requestJson<VerifyResponse>('/api/web/totp/verify', {
    method: 'POST',
    headers: { 'X-TAuth-Web': '1' },
    body: JSON.stringify(params),
  });
}

export function formatOtpDisplay(token: string): string {
  if (token.length === 6) {
    return `${token.slice(0, 3)} ${token.slice(3)}`;
  }
  if (token.length === 8) {
    return `${token.slice(0, 4)} ${token.slice(4)}`;
  }
  return token;
}
