import type {
  BatchResponse,
  ParseResponse,
  TotpSettings,
  TotpTokenResponse,
  VerifyResponse,
} from '../types/totp';
import { loadApiToken } from './storage';

export interface HealthResponse {
  status: string;
  service: string;
  stateless: boolean;
  authRequired: boolean;
  serverTime: number;
  uptimeSeconds: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function getAuthHeaders(explicitToken?: string): Record<string, string> {
  const token = (explicitToken ?? loadApiToken()).trim();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function requestJson<T>(
  url: string,
  init?: RequestInit,
  explicitToken?: string,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(explicitToken),
      ...(init?.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      payload.error || `Request failed with status ${response.status}`,
      response.status,
      payload.code || 'HTTP_ERROR',
    );
  }
  return payload as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health', { method: 'GET' });
}

export function verifyApiTokenRequest(token: string): Promise<{ authenticated: boolean }> {
  return requestJson<{ authenticated: boolean }>(
    '/api/auth/verify',
    { method: 'GET' },
    token,
  );
}

export function fetchBatchTotp(
  items: Array<string | { id?: string; label?: string; input: string }>,
  settings?: Partial<TotpSettings>,
): Promise<BatchResponse> {
  return requestJson<BatchResponse>('/api/totp/batch', {
    method: 'POST',
    body: JSON.stringify({
      items,
      ...settings,
    }),
  });
}

export function fetchSingleTotp(
  input: string,
  settings?: Partial<TotpSettings>,
): Promise<TotpTokenResponse> {
  return requestJson<TotpTokenResponse>('/api/totp/generate', {
    method: 'POST',
    body: JSON.stringify({
      input,
      ...settings,
    }),
  });
}

export function verifyTotpCode(params: {
  input: string;
  token: string;
  window: number;
  digits?: number;
  period?: number;
  algorithm?: string;
}): Promise<VerifyResponse> {
  return requestJson<VerifyResponse>('/api/totp/verify', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function parseTotpInput(input: string): Promise<ParseResponse> {
  return requestJson<ParseResponse>('/api/totp/parse', {
    method: 'POST',
    body: JSON.stringify({ input }),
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
