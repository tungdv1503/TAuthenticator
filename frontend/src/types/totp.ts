export type TotpAlgorithm = 'SHA1' | 'SHA256' | 'SHA512';

export interface TotpSettings {
  digits: 6 | 7 | 8;
  period: number;
  algorithm: TotpAlgorithm;
}

export interface TotpTokenResponse {
  token: string;
  remaining: number;
  period: number;
  digits: number;
  algorithm: TotpAlgorithm;
  expiresAt: number;
  serverTime: number;
  label?: string;
  issuer?: string;
}

export interface BatchSuccessItem extends TotpTokenResponse {
  index: number;
  id?: string;
  ok: true;
}

export interface BatchErrorItem {
  index: number;
  id?: string;
  label?: string;
  ok: false;
  error: string;
  code: string;
}

export type BatchResultItem = BatchSuccessItem | BatchErrorItem;

export interface BatchResponse {
  results: BatchResultItem[];
  serverTime: number;
  nextAllowedAt?: number;
}

export interface VerifyResponse {
  valid: boolean;
  delta: number | null;
  serverTime: number;
  nextAllowedAt?: number;
}

export interface ParseResponse {
  valid: boolean;
  source: 'otpauth' | 'labeled' | 'raw';
  label?: string;
  issuer?: string;
  digits: number;
  period: number;
  algorithm: TotpAlgorithm;
  keyByteLength: number;
}

export interface SavedAccount {
  id: string;
  label: string;
  input: string;
  createdAt: number;
}

export type ActiveTab = 'generator' | 'saved' | 'verify' | 'api';
