const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const BASE32_LOOKUP: Record<string, number> = Object.fromEntries(
  BASE32_ALPHABET.split('').map((char, index) => [char, index]),
);

export class InvalidSecretError extends Error {
  readonly code = 'INVALID_SECRET';

  constructor(message: string) {
    super(message);
    this.name = 'InvalidSecretError';
  }
}

/**
 * Strips whitespace, hyphens, and trailing '=' padding, then uppercases.
 */
export function normalizeBase32(input: string): string {
  return input
    .trim()
    .replace(/[\s-]+/g, '')
    .replace(/=+$/, '')
    .toUpperCase();
}

/**
 * Decodes an RFC 4648 Base32 string into raw bytes.
 * Throws InvalidSecretError if empty or containing invalid characters.
 */
export function decodeBase32(input: string): Buffer {
  const cleaned = normalizeBase32(input);

  if (cleaned.length === 0) {
    throw new InvalidSecretError('Secret key is required.');
  }

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const idx = BASE32_LOOKUP[char];
    if (idx === undefined) {
      throw new InvalidSecretError(
        `Invalid Base32 character "${char}" at position ${i + 1}. Expected A-Z and 2-7.`,
      );
    }

    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  if (bytes.length === 0) {
    throw new InvalidSecretError('Secret key is too short to decode.');
  }

  return Buffer.from(bytes);
}

export function isValidBase32(input: string): boolean {
  try {
    decodeBase32(input);
    return true;
  } catch {
    return false;
  }
}
