import type { SavedAccount } from '../types/totp';

const ACCOUNTS_KEY = 'tauthenticator.saved.v1';
const API_TOKEN_KEY = 'tauthenticator.api-token.v1';

export function loadSavedAccounts(): SavedAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedAccount =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        typeof item.input === 'string',
    );
  } catch {
    return [];
  }
}

export function persistSavedAccounts(accounts: SavedAccount[]): void {
  window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function createSavedAccount(label: string, input: string): SavedAccount {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id,
    label: label.trim() || 'Untitled 2FA',
    input: input.trim(),
    createdAt: Date.now(),
  };
}

export function loadApiToken(): string {
  try {
    return window.localStorage.getItem(API_TOKEN_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function persistApiToken(token: string): void {
  const trimmed = token.trim();
  if (!trimmed) {
    window.localStorage.removeItem(API_TOKEN_KEY);
    return;
  }
  window.localStorage.setItem(API_TOKEN_KEY, trimmed);
}
