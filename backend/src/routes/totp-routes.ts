import type { FastifyInstance, FastifyReply, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { decodeBase32, InvalidSecretError } from '../totp/base32.js';
import {
  generateTotp,
  InvalidTotpOptionError,
  normalizeAlgorithm,
  normalizeDigits,
  normalizePeriod,
  verifyTotp,
  type TotpAlgorithm,
} from '../totp/totp-engine.js';
import { parseFlexibleInput } from '../totp/uri-parser.js';

const MAX_BATCH_ITEMS = 100;

interface SecretQuery {
  digits?: string;
  period?: string;
  algorithm?: string;
}

interface GenerateBody {
  secret?: string;
  uri?: string;
  input?: string;
  label?: string;
  digits?: number | string;
  period?: number | string;
  algorithm?: string;
}

interface BatchItemObject {
  id?: string;
  label?: string;
  secret?: string;
  uri?: string;
  input?: string;
  digits?: number | string;
  period?: number | string;
  algorithm?: string;
}

interface BatchBody {
  items?: Array<string | BatchItemObject>;
  digits?: number | string;
  period?: number | string;
  algorithm?: string;
}

interface VerifyBody {
  secret?: string;
  uri?: string;
  input?: string;
  token?: string;
  digits?: number | string;
  period?: number | string;
  algorithm?: string;
  window?: number | string;
}

interface ParseBody {
  input?: string;
  uri?: string;
}

function setNoStoreHeaders(reply: FastifyReply): void {
  reply.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  reply.header('Pragma', 'no-cache');
  reply.header('Expires', '0');
}

function handleTotpError(error: unknown, reply: FastifyReply) {
  if (error instanceof InvalidSecretError || error instanceof InvalidTotpOptionError) {
    return reply.code(400).send({
      error: error.message,
      code: error.code,
    });
  }
  throw error;
}

function resolveOptions(
  explicit: { digits?: number | string; period?: number | string; algorithm?: string },
  parsed: { digits?: number; period?: number; algorithm?: TotpAlgorithm },
  fallback?: { digits?: number; period?: number; algorithm?: TotpAlgorithm },
) {
  const digits =
    explicit.digits !== undefined && explicit.digits !== ''
      ? normalizeDigits(explicit.digits)
      : (parsed.digits ?? fallback?.digits ?? 6);
  const period =
    explicit.period !== undefined && explicit.period !== ''
      ? normalizePeriod(explicit.period)
      : (parsed.period ?? fallback?.period ?? 30);
  const algorithm =
    explicit.algorithm !== undefined && explicit.algorithm !== ''
      ? normalizeAlgorithm(explicit.algorithm)
      : (parsed.algorithm ?? fallback?.algorithm ?? 'SHA1');

  return { digits, period, algorithm };
}

function executeBatch(body: BatchBody, reply: FastifyReply, nextAllowedAt?: number) {
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return reply.code(400).send({
      error: 'Field "items" must be a non-empty array.',
      code: 'INVALID_BATCH',
    });
  }

  if (body.items.length > MAX_BATCH_ITEMS) {
    return reply.code(400).send({
      error: `Batch limit exceeded. Maximum ${MAX_BATCH_ITEMS} items per request.`,
      code: 'BATCH_LIMIT_EXCEEDED',
    });
  }

  const defaultOpts = resolveOptions(body, {});
  const now = Date.now();

  const results = body.items.map((item, index) => {
    const isString = typeof item === 'string';
    const raw = isString ? item : (item?.uri ?? item?.input ?? item?.secret ?? '');
    const itemId = isString ? undefined : item?.id;
    const explicitLabel = isString ? undefined : item?.label?.trim();

    try {
      const parsed = parseFlexibleInput(raw);
      const opts = resolveOptions(isString ? {} : item, parsed, defaultOpts);
      const generated = generateTotp(parsed.secret, { ...opts, timestamp: now });

      return {
        index,
        id: itemId,
        label: explicitLabel || parsed.label,
        issuer: parsed.issuer,
        ok: true as const,
        ...generated,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to generate token for item.';
      const code =
        error instanceof InvalidSecretError || error instanceof InvalidTotpOptionError
          ? error.code
          : 'UNKNOWN_ERROR';

      return {
        index,
        id: itemId,
        label: explicitLabel,
        ok: false as const,
        error: message,
        code,
      };
    }
  });

  return {
    results,
    serverTime: now,
    ...(nextAllowedAt !== undefined ? { nextAllowedAt } : {}),
  };
}

function executeVerify(body: VerifyBody, reply: FastifyReply, nextAllowedAt?: number) {
  const raw = body.uri ?? body.input ?? body.secret ?? '';
  const token = typeof body.token === 'string' ? body.token : '';

  if (!token.trim()) {
    return reply.code(400).send({
      error: 'Field "token" is required.',
      code: 'MISSING_TOKEN',
    });
  }

  const parsed = parseFlexibleInput(raw);
  const opts = resolveOptions(body, parsed);
  const window =
    body.window !== undefined && body.window !== '' ? Number(body.window) : undefined;

  return {
    ...verifyTotp(parsed.secret, token, { ...opts, window }),
    ...(nextAllowedAt !== undefined ? { nextAllowedAt } : {}),
  };
}

export interface TotpRoutesOptions {
  authPreHandler: preHandlerHookHandler;
  webGuardPreHandler: preHandlerHookHandler;
}

export async function registerTotpRoutes(
  app: FastifyInstance,
  options: TotpRoutesOptions,
): Promise<void> {
  const externalAuth = { preHandler: options.authPreHandler };
  const webGuard = { preHandler: options.webGuardPreHandler };

  // --- External Integration API Routes (API_TOKEN required) ---

  const handleGetBySecret = async (
    request: { params: { secret: string }; query: SecretQuery },
    reply: FastifyReply,
  ) => {
    setNoStoreHeaders(reply);
    try {
      const rawSecret = request.params.secret ?? '';
      const parsed = parseFlexibleInput(rawSecret);
      const opts = resolveOptions(request.query ?? {}, parsed);
      return generateTotp(parsed.secret, opts);
    } catch (error) {
      return handleTotpError(error, reply);
    }
  };

  app.get<{ Params: { secret: string }; Querystring: SecretQuery }>(
    '/tok/:secret',
    externalAuth,
    handleGetBySecret,
  );
  app.get<{ Params: { secret: string }; Querystring: SecretQuery }>(
    '/api/totp/:secret',
    externalAuth,
    handleGetBySecret,
  );

  app.post<{ Body: GenerateBody }>('/api/totp/generate', externalAuth, async (request, reply) => {
    setNoStoreHeaders(reply);
    try {
      const body = request.body ?? {};
      const raw = body.uri ?? body.input ?? body.secret ?? '';
      const parsed = parseFlexibleInput(raw);
      const opts = resolveOptions(body, parsed);
      const result = generateTotp(parsed.secret, opts);

      return {
        ...result,
        label: body.label?.trim() || parsed.label,
        issuer: parsed.issuer,
      };
    } catch (error) {
      return handleTotpError(error, reply);
    }
  });

  app.post<{ Body: BatchBody }>('/api/totp/batch', externalAuth, async (request, reply) => {
    setNoStoreHeaders(reply);
    try {
      return executeBatch(request.body ?? {}, reply);
    } catch (error) {
      return handleTotpError(error, reply);
    }
  });

  app.post<{ Body: VerifyBody }>('/api/totp/verify', externalAuth, async (request, reply) => {
    setNoStoreHeaders(reply);
    try {
      return executeVerify(request.body ?? {}, reply);
    } catch (error) {
      return handleTotpError(error, reply);
    }
  });

  app.post<{ Body: ParseBody }>('/api/totp/parse', externalAuth, async (request, reply) => {
    setNoStoreHeaders(reply);
    try {
      const body = request.body ?? {};
      const raw = body.uri ?? body.input ?? '';
      const parsed = parseFlexibleInput(raw);
      const decoded = decodeBase32(parsed.secret);

      return {
        valid: true,
        source: parsed.source,
        label: parsed.label,
        issuer: parsed.issuer,
        digits: parsed.digits ?? 6,
        period: parsed.period ?? 30,
        algorithm: parsed.algorithm ?? 'SHA1',
        keyByteLength: decoded.length,
      };
    } catch (error) {
      return handleTotpError(error, reply);
    }
  });

  // --- Web UI Routes (No API_TOKEN needed; strict 15-second per-IP cooldown) ---

  app.post<{ Body: BatchBody }>(
    '/api/web/totp/batch',
    webGuard,
    async (request: FastifyRequest<{ Body: BatchBody }>, reply) => {
      setNoStoreHeaders(reply);
      try {
        return executeBatch(request.body ?? {}, reply, request.webNextAllowedAt);
      } catch (error) {
        return handleTotpError(error, reply);
      }
    },
  );

  app.post<{ Body: VerifyBody }>(
    '/api/web/totp/verify',
    webGuard,
    async (request: FastifyRequest<{ Body: VerifyBody }>, reply) => {
      setNoStoreHeaders(reply);
      try {
        return executeVerify(request.body ?? {}, reply, request.webNextAllowedAt);
      } catch (error) {
        return handleTotpError(error, reply);
      }
    },
  );
}
