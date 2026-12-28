import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';

const DEMO_SECRET = 'JBSWY3DPEHPK3PXP';
const TEST_TOKEN = 'tauth_test_primary_token_1234567890';
const ROTATED_TOKEN = 'tauth_test_secondary_token_0987654321';
const AUTH_HEADERS = { authorization: `Bearer ${TEST_TOKEN}` };

describe('TAuthenticator REST API (Token Protected)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({
      disableRateLimit: true,
      config: {
        apiTokens: [TEST_TOKEN, ROTATED_TOKEN],
        allowUnauthenticated: false,
      },
    });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health stays public and reports authRequired=true', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe('ok');
    expect(body.stateless).toBe(true);
    expect(body.authRequired).toBe(true);
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('rejects requests without a token with 401 UNAUTHORIZED', async () => {
    const endpoints = [
      { method: 'GET' as const, url: `/tok/${DEMO_SECRET}` },
      { method: 'GET' as const, url: `/api/totp/${DEMO_SECRET}` },
      { method: 'GET' as const, url: '/api/auth/verify' },
      { method: 'POST' as const, url: '/api/totp/generate', payload: { secret: DEMO_SECRET } },
      { method: 'POST' as const, url: '/api/totp/batch', payload: { items: [DEMO_SECRET] } },
      {
        method: 'POST' as const,
        url: '/api/totp/verify',
        payload: { secret: DEMO_SECRET, token: '123456' },
      },
      { method: 'POST' as const, url: '/api/totp/parse', payload: { input: DEMO_SECRET } },
    ];

    for (const req of endpoints) {
      const res = await app.inject(req);
      expect(res.statusCode).toBe(401);
      expect(res.json().code).toBe('UNAUTHORIZED');
      expect(res.headers['www-authenticate']).toContain('Bearer');
    }
  });

  it('rejects invalid token with 401 UNAUTHORIZED', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/totp/generate',
      headers: { authorization: 'Bearer tauth_wrong_token' },
      payload: { secret: DEMO_SECRET },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json().code).toBe('UNAUTHORIZED');
  });

  it('accepts X-API-Key header and rotated secondary token', async () => {
    const resKey = await app.inject({
      method: 'GET',
      url: '/api/auth/verify',
      headers: { 'x-api-key': TEST_TOKEN },
    });
    expect(resKey.statusCode).toBe(200);
    expect(resKey.json().authenticated).toBe(true);

    const resRotated = await app.inject({
      method: 'GET',
      url: `/tok/${DEMO_SECRET}`,
      headers: { authorization: `Bearer ${ROTATED_TOKEN}` },
    });
    expect(resRotated.statusCode).toBe(200);
    expect(resRotated.json().token).toMatch(/^\d{6}$/);
  });

  it('fails closed with 503 when no API_TOKEN is configured', async () => {
    const unconfiguredApp = await buildApp({
      disableRateLimit: true,
      config: { apiTokens: [], allowUnauthenticated: false },
    });
    await unconfiguredApp.ready();

    try {
      const res = await unconfiguredApp.inject({
        method: 'GET',
        url: `/tok/${DEMO_SECRET}`,
        headers: AUTH_HEADERS,
      });
      expect(res.statusCode).toBe(503);
      expect(res.json().code).toBe('AUTH_NOT_CONFIGURED');
    } finally {
      await unconfiguredApp.close();
    }
  });

  it('GET /tok/:secret returns 2fa.live-compatible token with no-store headers', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/tok/${DEMO_SECRET}`,
      headers: AUTH_HEADERS,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.token).toMatch(/^\d{6}$/);
    expect(body.remaining).toBeGreaterThanOrEqual(1);
    expect(body.remaining).toBeLessThanOrEqual(30);
    expect(body.period).toBe(30);
    expect(res.headers['cache-control']).toContain('no-store');
  });

  it('GET /api/totp/:secret supports custom digits and algorithm', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/api/totp/${DEMO_SECRET}?digits=8&period=60&algorithm=SHA256`,
      headers: AUTH_HEADERS,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.token).toMatch(/^\d{8}$/);
    expect(body.period).toBe(60);
    expect(body.algorithm).toBe('SHA256');
  });

  it('returns 400 on invalid Base32 secret', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/tok/INVALID_0189!',
      headers: AUTH_HEADERS,
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe('INVALID_SECRET');
  });

  it('POST /api/totp/generate supports otpauth:// URI', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/totp/generate',
      headers: AUTH_HEADERS,
      payload: {
        uri: `otpauth://totp/Cloudflare:ops@company.dev?secret=${DEMO_SECRET}&issuer=Cloudflare&digits=6`,
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.token).toMatch(/^\d{6}$/);
    expect(body.issuer).toBe('Cloudflare');
    expect(body.label).toBe('ops@company.dev');
  });

  it('POST /api/totp/batch isolates errors per item', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/totp/batch',
      headers: AUTH_HEADERS,
      payload: {
        items: [
          `GitHub | ${DEMO_SECRET}`,
          'Broken | NOT-VALID-9999',
          { id: 'acc-3', label: 'NPM', secret: DEMO_SECRET, digits: 8 },
        ],
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.results).toHaveLength(3);
    expect(body.results[0]).toMatchObject({ ok: true, label: 'GitHub', digits: 6 });
    expect(body.results[1]).toMatchObject({ ok: false, code: 'INVALID_SECRET' });
    expect(body.results[2]).toMatchObject({ ok: true, id: 'acc-3', label: 'NPM', digits: 8 });
  });

  it('POST /api/totp/verify verifies a freshly generated token', async () => {
    const gen = await app.inject({
      method: 'POST',
      url: '/api/totp/generate',
      headers: AUTH_HEADERS,
      payload: { secret: DEMO_SECRET },
    });
    const { token } = gen.json();

    const verifyOk = await app.inject({
      method: 'POST',
      url: '/api/totp/verify',
      headers: AUTH_HEADERS,
      payload: { secret: DEMO_SECRET, token },
    });
    expect(verifyOk.statusCode).toBe(200);
    expect(verifyOk.json()).toMatchObject({ valid: true, delta: 0 });

    const verifyFail = await app.inject({
      method: 'POST',
      url: '/api/totp/verify',
      headers: AUTH_HEADERS,
      payload: {
        secret: DEMO_SECRET,
        token: token === '000000' ? '999999' : '000000',
        window: 0,
      },
    });
    expect(verifyFail.statusCode).toBe(200);
    expect(verifyFail.json().valid).toBe(false);
  });

  it('POST /api/totp/parse validates and extracts URI metadata', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/totp/parse',
      headers: AUTH_HEADERS,
      payload: {
        input: `otpauth://totp/Stripe:billing@northwind.dev?secret=${DEMO_SECRET}&issuer=Stripe&period=30`,
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      valid: true,
      source: 'otpauth',
      issuer: 'Stripe',
      label: 'billing@northwind.dev',
      digits: 6,
      period: 30,
      algorithm: 'SHA1',
      keyByteLength: 10,
    });
  });

  it('Web UI routes work without API_TOKEN and enforce 15s anti-spam cooldown', async () => {
    const webApp = await buildApp({
      disableRateLimit: true,
      config: {
        apiTokens: [TEST_TOKEN],
        allowUnauthenticated: false,
        webCooldownSeconds: 15,
        corsOrigin: 'http://localhost:5173',
      },
    });
    await webApp.ready();

    try {
      // Non-browser direct call without Web headers is rejected with 403
      const blockedDirect = await webApp.inject({
        method: 'POST',
        url: '/api/web/totp/batch',
        payload: { items: [DEMO_SECRET] },
      });
      expect(blockedDirect.statusCode).toBe(403);
      expect(blockedDirect.json().code).toBe('WEB_ORIGIN_ONLY');

      // Cross-site request is rejected with 403
      const blockedCrossSite = await webApp.inject({
        method: 'POST',
        url: '/api/web/totp/batch',
        headers: {
          'x-tauth-web': '1',
          origin: 'https://evil.example',
          'sec-fetch-site': 'cross-site',
        },
        payload: { items: [DEMO_SECRET] },
      });
      expect(blockedCrossSite.statusCode).toBe(403);
      expect(blockedCrossSite.json().code).toBe('WEB_ORIGIN_ONLY');

      // First legitimate Web UI request succeeds without API_TOKEN
      const webHeaders = {
        'x-tauth-web': '1',
        origin: 'http://localhost:5173',
        'sec-fetch-site': 'same-origin',
      };
      const firstReq = await webApp.inject({
        method: 'POST',
        url: '/api/web/totp/batch',
        headers: webHeaders,
        payload: { items: [`GitHub | ${DEMO_SECRET}`] },
      });
      expect(firstReq.statusCode).toBe(200);
      expect(firstReq.headers['x-web-cooldown-seconds']).toBe('15');
      expect(firstReq.json().results[0]).toMatchObject({ ok: true, label: 'GitHub' });
      expect(typeof firstReq.json().nextAllowedAt).toBe('number');

      // Immediate second Web UI request from same IP is blocked with 429 WEB_COOLDOWN
      const secondReq = await webApp.inject({
        method: 'POST',
        url: '/api/web/totp/verify',
        headers: webHeaders,
        payload: { secret: DEMO_SECRET, token: firstReq.json().results[0].token },
      });
      expect(secondReq.statusCode).toBe(429);
      expect(secondReq.json().code).toBe('WEB_COOLDOWN');
      expect(secondReq.json().retryAfterSeconds).toBeGreaterThanOrEqual(1);
      expect(secondReq.json().retryAfterSeconds).toBeLessThanOrEqual(15);
      expect(Number(secondReq.headers['retry-after'])).toBeGreaterThanOrEqual(1);

      // External API with API_TOKEN is NOT affected by the 15s web cooldown
      const externalReq = await webApp.inject({
        method: 'POST',
        url: '/api/totp/generate',
        headers: AUTH_HEADERS,
        payload: { secret: DEMO_SECRET },
      });
      expect(externalReq.statusCode).toBe(200);
      expect(externalReq.json().token).toMatch(/^\d{6}$/);
    } finally {
      await webApp.close();
    }
  });
});
