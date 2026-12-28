import type { FastifyInstance, preHandlerHookHandler } from 'fastify';

export interface HealthRoutesOptions {
  authRequired: boolean;
  webCooldownSeconds: number;
  authPreHandler: preHandlerHookHandler;
}

export async function registerHealthRoutes(
  app: FastifyInstance,
  options: HealthRoutesOptions,
): Promise<void> {
  app.get('/api/health', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    return {
      status: 'ok',
      service: 't-authenticator-api',
      stateless: true,
      authRequired: options.authRequired,
      webCooldownSeconds: options.webCooldownSeconds,
      serverTime: Date.now(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  });

  // Protected endpoint so external clients can verify an API token without generating an OTP
  app.get(
    '/api/auth/verify',
    { preHandler: options.authPreHandler },
    async (_request, reply) => {
      reply.header('Cache-Control', 'no-store');
      return {
        authenticated: true,
        serverTime: Date.now(),
      };
    },
  );
}
