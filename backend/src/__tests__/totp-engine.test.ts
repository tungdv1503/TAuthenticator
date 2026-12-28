import { describe, expect, it } from 'vitest';
import { decodeBase32, InvalidSecretError, normalizeBase32 } from '../totp/base32.js';
import { generateTotp, verifyTotp } from '../totp/totp-engine.js';
import { parseFlexibleInput, parseOtpAuthUri } from '../totp/uri-parser.js';

// Official RFC 6238 Appendix B secrets encoded as Base32:
// SHA1:   "12345678901234567890" (20 bytes)
const RFC_SHA1_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
// SHA256: "12345678901234567890123456789012" (32 bytes)
const RFC_SHA256_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA';
// SHA512: "1234567890123456789012345678901234567890123456789012345678901234" (64 bytes)
const RFC_SHA512_SECRET =
  'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA';

describe('base32', () => {
  it('normalizes whitespace, hyphens, lowercase, and padding', () => {
    expect(normalizeBase32(' jbsw-y3dp ehpk 3pxp=== ')).toBe('JBSWY3DPEHPK3PXP');
  });

  it('decodes RFC 4648 Base32 accurately', () => {
    expect(decodeBase32(RFC_SHA1_SECRET).toString('ascii')).toBe('12345678901234567890');
  });

  it('rejects invalid Base32 characters', () => {
    expect(() => decodeBase32('JBSW1890')).toThrow(InvalidSecretError);
    expect(() => decodeBase32('   ')).toThrow(InvalidSecretError);
  });
});

describe('RFC 6238 TOTP test vectors', () => {
  const vectors: Array<{
    timeSec: number;
    sha1: string;
    sha256: string;
    sha512: string;
  }> = [
    { timeSec: 59, sha1: '94287082', sha256: '46119246', sha512: '90693936' },
    { timeSec: 1111111109, sha1: '07081804', sha256: '68084774', sha512: '25091201' },
    { timeSec: 1111111111, sha1: '14050471', sha256: '67062674', sha512: '99943326' },
    { timeSec: 1234567890, sha1: '89005924', sha256: '91819424', sha512: '93441116' },
    { timeSec: 2000000000, sha1: '69279037', sha256: '90698825', sha512: '38618901' },
    { timeSec: 20000000000, sha1: '65353130', sha256: '77737706', sha512: '47863826' },
  ];

  for (const v of vectors) {
    it(`matches SHA1, SHA256, SHA512 at T=${v.timeSec}`, () => {
      const ts = v.timeSec * 1000;
      expect(generateTotp(RFC_SHA1_SECRET, { digits: 8, algorithm: 'SHA1', timestamp: ts }).token).toBe(
        v.sha1,
      );
      expect(
        generateTotp(RFC_SHA256_SECRET, { digits: 8, algorithm: 'SHA256', timestamp: ts }).token,
      ).toBe(v.sha256);
      expect(
        generateTotp(RFC_SHA512_SECRET, { digits: 8, algorithm: 'SHA512', timestamp: ts }).token,
      ).toBe(v.sha512);
    });
  }

  it('computes remaining seconds and expiresAt properly', () => {
    const res = generateTotp(RFC_SHA1_SECRET, { timestamp: 59_000, period: 30, digits: 6 });
    expect(res.token).toBe('287082');
    expect(res.remaining).toBe(1);
    expect(res.expiresAt).toBe(60_000);
  });
});

describe('verifyTotp', () => {
  it('verifies current and adjacent window steps with delta', () => {
    const current = generateTotp(RFC_SHA1_SECRET, { timestamp: 1_700_000_010_000 });
    const prev = generateTotp(RFC_SHA1_SECRET, { timestamp: 1_700_000_010_000 - 30_000 });

    expect(
      verifyTotp(RFC_SHA1_SECRET, current.token, { timestamp: 1_700_000_010_000, window: 1 }),
    ).toMatchObject({ valid: true, delta: 0 });

    expect(
      verifyTotp(RFC_SHA1_SECRET, prev.token, { timestamp: 1_700_000_010_000, window: 1 }),
    ).toMatchObject({ valid: true, delta: -1 });

    expect(
      verifyTotp(RFC_SHA1_SECRET, prev.token, { timestamp: 1_700_000_010_000, window: 0 }),
    ).toMatchObject({ valid: false, delta: null });
  });

  it('rejects malformed tokens safely', () => {
    expect(verifyTotp(RFC_SHA1_SECRET, 'abcdef', { timestamp: 59_000 })).toMatchObject({
      valid: false,
      delta: null,
    });
  });
});

describe('uri-parser', () => {
  it('parses standard otpauth://totp URI', () => {
    const parsed = parseOtpAuthUri(
      'otpauth://totp/GitHub:alice%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=GitHub&algorithm=SHA256&digits=8&period=60',
    );
    expect(parsed).toEqual({
      secret: 'JBSWY3DPEHPK3PXP',
      label: 'alice@example.com',
      issuer: 'GitHub',
      digits: 8,
      period: 60,
      algorithm: 'SHA256',
      source: 'otpauth',
    });
  });

  it('parses labeled pipe-delimited input', () => {
    const parsed = parseFlexibleInput('AWS Prod | jbsw y3dp ehpk 3pxp');
    expect(parsed).toEqual({
      secret: 'JBSWY3DPEHPK3PXP',
      label: 'AWS Prod',
      source: 'labeled',
    });
  });
});
