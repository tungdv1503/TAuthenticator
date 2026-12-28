import { InvalidSecretError, normalizeBase32 } from './base32.js';
import {
  normalizeAlgorithm,
  normalizeDigits,
  normalizePeriod,
  type TotpAlgorithm,
} from './totp-engine.js';

export interface ParsedTotpInput {
  secret: string;
  label?: string;
  issuer?: string;
  digits?: number;
  period?: number;
  algorithm?: TotpAlgorithm;
  source: 'otpauth' | 'labeled' | 'raw';
}

/**
 * Parses an otpauth://totp/... URI into structured TOTP parameters.
 */
export function parseOtpAuthUri(uri: string): ParsedTotpInput {
  let url: URL;
  try {
    url = new URL(uri.trim());
  } catch {
    throw new InvalidSecretError('Malformed otpauth:// URI.');
  }

  if (url.protocol !== 'otpauth:') {
    throw new InvalidSecretError('URI must start with otpauth://.');
  }

  const type = url.hostname.toLowerCase();
  if (type !== 'totp') {
    throw new InvalidSecretError(`Unsupported OTP type "${type}". Only totp is supported.`);
  }

  const secretParam = url.searchParams.get('secret');
  if (!secretParam) {
    throw new InvalidSecretError('otpauth:// URI is missing the "secret" parameter.');
  }

  const rawPath = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  let issuer = url.searchParams.get('issuer')?.trim() || undefined;
  let label = rawPath.trim() || undefined;

  if (label && label.includes(':')) {
    const [prefix, ...rest] = label.split(':');
    const accountName = rest.join(':').trim();
    if (!issuer && prefix.trim()) {
      issuer = prefix.trim();
    }
    label = accountName || label;
  }

  const digitsParam = url.searchParams.get('digits');
  const periodParam = url.searchParams.get('period');
  const algorithmParam = url.searchParams.get('algorithm');

  return {
    secret: normalizeBase32(secretParam),
    label,
    issuer,
    digits: digitsParam ? normalizeDigits(digitsParam) : undefined,
    period: periodParam ? normalizePeriod(periodParam) : undefined,
    algorithm: algorithmParam ? normalizeAlgorithm(algorithmParam) : undefined,
    source: 'otpauth',
  };
}

/**
 * Parses flexible user input:
 * - otpauth://totp/...
 * - "Label | SECRET" or "Label\tSECRET"
 * - Raw Base32 secret ("JBSW Y3DP EHPK 3PXP")
 */
export function parseFlexibleInput(input: string): ParsedTotpInput {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new InvalidSecretError('Input is empty.');
  }

  if (trimmed.toLowerCase().startsWith('otpauth://')) {
    return parseOtpAuthUri(trimmed);
  }

  // Support pipe or tab separated "label | secret" (also common in 2fa.live batch workflows)
  const separatorMatch = trimmed.match(/^(.+?)\s*(?:\||\t)\s*([A-Za-z2-7\s=-]+)$/);
  if (separatorMatch) {
    const label = separatorMatch[1].trim();
    const secret = normalizeBase32(separatorMatch[2]);
    if (secret.length > 0) {
      return {
        secret,
        label: label || undefined,
        source: 'labeled',
      };
    }
  }

  return {
    secret: normalizeBase32(trimmed),
    source: 'raw',
  };
}
