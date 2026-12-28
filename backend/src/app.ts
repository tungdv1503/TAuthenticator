import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import { createTokenAuthHook } from './auth/token-auth.js';
import { createWebGuardHook } from './auth/web-cooldown.js';
import { loadConfig, type AppConfig } from './config.js';
import { registerHealthRoutes } from './routes/health-routes.js';
import { registerTotpRoutes } from './routes/totp-routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface BuildAppOptions {
  config?: Partial<AppConfig>;
  disableRateLimit?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config: AppConfig = {
    ...loadConfig(),
    ...options.config,
  };

  // Keep logger disabled so 2FA secrets and API tokens are never written to stdout logs.
  const app = Fastify({
    logger: false,
    bodyLimit: 256 * 1024, // 256 KB max JSON body
    trustProxy: config.trustProxy,
  });

  await app.register(cors, {
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-TAuth-Web'],
    exposedHeaders: ['Retry-After', 'X-Web-Cooldown-Seconds', 'X-Web-Next-Allowed-At'],
  });

  if (!options.disableRateLimit) {
    await app.register(rateLimit, {
      max: config.rateLimitMax,
      timeWindow: config.rateLimitWindowMs,
      errorResponseBuilder: () => ({
        error: 'Too many requests. Please slow down.',
        code: 'RATE_LIMITED',
      }),
    });
  }

  // Baseline security headers on all responses
  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'no-referrer');
    return payload;
  });

  const authPreHandler = createTokenAuthHook({
    apiTokens: config.apiTokens,
    allowUnauthenticated: config.allowUnauthenticated,
  });
  const webGuardPreHandler = createWebGuardHook({
    cooldownMs: config.webCooldownSeconds * 1000,
    corsOrigin: config.corsOrigin,
  });
  const authRequired = !config.allowUnauthenticated || config.apiTokens.length > 0;

  await registerHealthRoutes(app, {
    authRequired,
    webCooldownSeconds: config.webCooldownSeconds,
    authPreHandler,
  });
  await registerTotpRoutes(app, { authPreHandler, webGuardPreHandler });

  // Serve built frontend static assets when available (single-server production mode)
  const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
  if (existsSync(frontendDistPath)) {
    await app.register(fastifyStatic, {
      root: frontendDistPath,
      prefix: '/',
      wildcard: false,
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/') || request.url.startsWith('/tok/')) {
        return reply.code(404).send({
          error: 'Endpoint not found.',
          code: 'NOT_FOUND',
        });
      }
      return reply.sendFile('index.html');
    });
  } else {
    app.setNotFoundHandler((_request, reply) => {
      return reply.code(404).send({
        error: 'Endpoint not found.',
        code: 'NOT_FOUND',
      });
    });
  }

  app.setErrorHandler((error, _request, reply) => {
    const statusCode =
      typeof (error as { statusCode?: number }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 500;

    if (statusCode >= 500) {
      return reply.code(500).send({
        error: 'Internal server error.',
        code: 'INTERNAL_ERROR',
      });
    }

    const message = error instanceof Error && error.message ? error.message : 'Bad request.';
    return reply.code(statusCode).send({
      error: message,
      code: 'REQUEST_ERROR',
    });
  });

  return app;
}
