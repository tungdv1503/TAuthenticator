import { createHmac, timingSafeEqual } from 'node:crypto';
import { decodeBase32 } from './base32.js';

export type TotpAlgorithm = 'SHA1' | 'SHA256' | 'SHA512';

export interface TotpOptions {
  digits?: number;
  period?: number;
  algorithm?: TotpAlgorithm;
  /** Unix timestamp in milliseconds; defaults to Date.now() */
  timestamp?: number;
}

export interface TotpResult {
  token: string;
  remaining: number;
  period: number;
  digits: number;
  algorithm: TotpAlgorithm;
  expiresAt: number;
  serverTime: number;
}

export interface VerifyTotpOptions extends TotpOptions {
  /** Number of periods before/after current step to accept (0..5, default 1) */
  window?: number;
}

export interface VerifyTotpResult {
  valid: boolean;
  delta: number | null;
  serverTime: number;
}

export class InvalidTotpOptionError extends Error {
  readonly code = 'INVALID_OPTION';

  constructor(message: string) {
    super(message);
    this.name = 'InvalidTotpOptionError';
  }
}

const NODE_HASH_MAP: Record<TotpAlgorithm, string> = {
  SHA1: 'sha1',
  SHA256: 'sha256',
  SHA512: 'sha512',
};

export function normalizeAlgorithm(value?: string): TotpAlgorithm {
  if (!value) return 'SHA1';
  const normalized = value.trim().toUpperCase().replace(/-/g, '');
  if (normalized === 'SHA1' || normalized === 'SHA256' || normalized === 'SHA512') {
    return normalized;
  }
  throw new InvalidTotpOptionError(
    `Unsupported algorithm "${value}". Use SHA1, SHA256, or SHA512.`,
  );
}

export function normalizeDigits(value?: number | string): number {
  if (value === undefined || value === null || value === '') return 6;
  const parsed = typeof value === 'number' ? value : Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 6 || parsed > 8) {
    throw new InvalidTotpOptionError('Digits must be an integer between 6 and 8.');
  }
  return parsed;
}

export function normalizePeriod(value?: number | string): number {
  if (value === undefined || value === null || value === '') return 30;
  const parsed = typeof value === 'number' ? value : Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 5 || parsed > 300) {
    throw new InvalidTotpOptionError('Period must be an integer between 5 and 300 seconds.');
  }
  return parsed;
}

export function normalizeWindow(value?: number | string): number {
  if (value === undefined || value === null || value === '') return 1;
  const parsed = typeof value === 'number' ? value : Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 5) {
    throw new InvalidTotpOptionError('Window must be an integer between 0 and 5.');
  }
  return parsed;
}

/**
 * Generates an RFC 4226 HOTP token from a decoded secret key and integer counter.
 */
export function generateHotpFromBuffer(
  key: Buffer,
  counter: bigint,
  digits: number,
  algorithm: TotpAlgorithm,
): string {
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(counter);

  const hmac = createHmac(NODE_HASH_MAP[algorithm], key).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;

  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** digits;
  return String(otp).padStart(digits, '0');
}

/**
 * Generates an RFC 6238 TOTP token from a Base32 secret key.
 */
export function generateTotp(secret: string, options: TotpOptions = {}): TotpResult {
  const digits = normalizeDigits(options.digits);
  const period = normalizePeriod(options.period);
  const algorithm = normalizeAlgorithm(options.algorithm);
  const serverTime = options.timestamp ?? Date.now();

  const key = decodeBase32(secret);
  const epochSeconds = Math.floor(serverTime / 1000);
  const counter = BigInt(Math.floor(epochSeconds / period));
  const token = generateHotpFromBuffer(key, counter, digits, algorithm);

  const elapsedInPeriod = epochSeconds % period;
  const remaining = period - elapsedInPeriod;
  const expiresAt = (Math.floor(epochSeconds / period) + 1) * period * 1000;

  return {
    token,
    remaining,
    period,
    digits,
    algorithm,
    expiresAt,
    serverTime,
  };
}

/**
 * Verifies a user-provided TOTP code against a Base32 secret using timing-safe comparison.
 */
export function verifyTotp(
  secret: string,
  candidateToken: string,
  options: VerifyTotpOptions = {},
): VerifyTotpResult {
  const digits = normalizeDigits(options.digits);
  const period = normalizePeriod(options.period);
  const algorithm = normalizeAlgorithm(options.algorithm);
  const window = normalizeWindow(options.window);
  const serverTime = options.timestamp ?? Date.now();

  const key = decodeBase32(secret);
  const cleanedToken = candidateToken.trim().replace(/\s+/g, '');

  if (!/^\d+$/.test(cleanedToken) || cleanedToken.length !== digits) {
    return { valid: false, delta: null, serverTime };
  }

  const candidateBuffer = Buffer.from(cleanedToken, 'utf8');
  const baseCounter = Math.floor(Math.floor(serverTime / 1000) / period);

  // Check exact match first, then +/-1, +/-2, ...
  const deltas: number[] = [0];
  for (let step = 1; step <= window; step++) {
    deltas.push(-step, step);
  }

  for (const delta of deltas) {
    const stepCounter = baseCounter + delta;
    if (stepCounter < 0) continue;

    const expected = generateHotpFromBuffer(key, BigInt(stepCounter), digits, algorithm);
    const expectedBuffer = Buffer.from(expected, 'utf8');

    if (timingSafeEqual(expectedBuffer, candidateBuffer)) {
      return { valid: true, delta, serverTime };
    }
  }

  return { valid: false, delta: null, serverTime };
}
