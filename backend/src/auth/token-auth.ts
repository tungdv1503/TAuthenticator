import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Extracts API token from either:
 * - Authorization: Bearer <token>
 * - X-API-Key: <token>
 */
export function extractApiToken(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (typeof authHeader === 'string') {
    const match = authHeader.trim().match(/^Bearer\s+(.+)$/i);
    if (match && match[1].trim().length > 0) {
      return match[1].trim();
    }
  }

  const apiKeyHeader = request.headers['x-api-key'];
  if (typeof apiKeyHeader === 'string' && apiKeyHeader.trim().length > 0) {
    return apiKeyHeader.trim();
  }
  if (Array.isArray(apiKeyHeader) && apiKeyHeader[0]?.trim()) {
    return apiKeyHeader[0].trim();
  }

  return null;
}

/**
 * Timing-safe verification against one or more configured API tokens.
 */
export function verifyApiToken(candidate: string, allowedTokens: readonly string[]): boolean {
  if (!candidate || allowedTokens.length === 0) return false;

  const candidateDigest = sha256(candidate);
  let matched = false;

  // Iterate all tokens without early exit to avoid leaking token count or position
  for (const allowed of allowedTokens) {
    const allowedDigest = sha256(allowed);
    if (timingSafeEqual(candidateDigest, allowedDigest)) {
      matched = true;
    }
  }

  return matched;
}

export interface TokenAuthOptions {
  apiTokens: readonly string[];
  allowUnauthenticated: boolean;
}

/**
 * Creates a fail-closed Fastify preHandler hook that enforces API token authentication.
 */
export function createTokenAuthHook(options: TokenAuthOptions) {
  const { apiTokens, allowUnauthenticated } = options;

  return async function enforceApiToken(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    if (allowUnauthenticated && apiTokens.length === 0) {
      return;
    }

    if (apiTokens.length === 0) {
      return reply
        .code(503)
        .header('Cache-Control', 'no-store')
        .send({
          error: 'API token is not configured on the server. Set API_TOKEN in .env.',
          code: 'AUTH_NOT_CONFIGURED',
        });
    }

    const token = extractApiToken(request);
    if (!token || !verifyApiToken(token, apiTokens)) {
      return reply
        .code(401)
        .header('WWW-Authenticate', 'Bearer realm="TAuthenticator API"')
        .header('Cache-Control', 'no-store')
        .send({
          error:
            'Unauthorized. Provide a valid API token via "Authorization: Bearer <token>" or "X-API-Key" header.',
          code: 'UNAUTHORIZED',
        });
    }
  };
}
