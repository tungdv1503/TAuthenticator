import type { FastifyReply, FastifyRequest } from 'fastify';

export interface WebGuardOptions {
  cooldownMs: number;
  corsOrigin: string | boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    webNextAllowedAt?: number;
  }
}

function isOriginAllowed(
  request: FastifyRequest,
  corsOrigin: string | boolean,
): boolean {
  const webHeader = request.headers['x-tauth-web'];
  if (webHeader !== '1') {
    return false;
  }

  const secFetchSite = request.headers['sec-fetch-site'];
  if (
    typeof secFetchSite === 'string' &&
    secFetchSite !== 'same-origin' &&
    secFetchSite !== 'same-site'
  ) {
    return false;
  }

  const origin = request.headers.origin;
  const referer = request.headers.referer;

  // Require at least one browser origin indicator so plain non-browser API scripts use /api/totp/*
  if (!origin && !referer && !secFetchSite) {
    return false;
  }

  if (typeof origin === 'string' && origin.length > 0 && typeof corsOrigin === 'string') {
    const requestHost = request.headers.host;
    try {
      const originUrl = new URL(origin);
      const matchesSameHost = Boolean(requestHost && originUrl.host === requestHost);
      const matchesConfigured = origin === corsOrigin;
      if (!matchesSameHost && !matchesConfigured) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * Enforces:
 * 1. Request must come from the Web UI (same-origin browser context + X-TAuth-Web header)
 * 2. Strict per-IP cooldown (default: 1 request per 15 seconds) to prevent web spam
 */
export function createWebGuardHook(options: WebGuardOptions) {
  const { cooldownMs, corsOrigin } = options;
  const cooldownSeconds = Math.max(1, Math.ceil(cooldownMs / 1000));
  const nextAllowedByIp = new Map<string, number>();

  function pruneExpired(now: number): void {
    if (nextAllowedByIp.size <= 1000) return;
    for (const [ip, allowedAt] of nextAllowedByIp.entries()) {
      if (allowedAt <= now) {
        nextAllowedByIp.delete(ip);
      }
    }
  }

  return async function enforceWebGuard(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    if (!isOriginAllowed(request, corsOrigin)) {
      return reply
        .code(403)
        .header('Cache-Control', 'no-store')
        .send({
          error:
            'This endpoint is reserved for the Web UI. For external API calls, use /api/totp/* with your API_TOKEN.',
          code: 'WEB_ORIGIN_ONLY',
        });
    }

    const now = Date.now();
    pruneExpired(now);

    const clientIp = request.ip || 'unknown';
    const nextAllowedAt = nextAllowedByIp.get(clientIp) ?? 0;

    if (now < nextAllowedAt) {
      const retryAfterSeconds = Math.max(1, Math.ceil((nextAllowedAt - now) / 1000));
      return reply
        .code(429)
        .header('Retry-After', String(retryAfterSeconds))
        .header('X-Web-Cooldown-Seconds', String(cooldownSeconds))
        .header('X-Web-Next-Allowed-At', String(nextAllowedAt))
        .header('Cache-Control', 'no-store')
        .send({
          error: `Web requests are limited to once every ${cooldownSeconds} seconds. Please wait ${retryAfterSeconds}s.`,
          code: 'WEB_COOLDOWN',
          retryAfterSeconds,
          nextAllowedAt,
          cooldownSeconds,
        });
    }

    const updatedNextAllowedAt = now + cooldownMs;
    nextAllowedByIp.set(clientIp, updatedNextAllowedAt);
    request.webNextAllowedAt = updatedNextAllowedAt;
    reply.header('X-Web-Cooldown-Seconds', String(cooldownSeconds));
    reply.header('X-Web-Next-Allowed-At', String(updatedNextAllowedAt));
  };
}
