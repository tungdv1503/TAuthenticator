import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en } from './en';
import type { Locale, TranslationDictionary } from './types';
import { vi } from './vi';

const LOCALE_STORAGE_KEY = 'tauthenticator.locale.v1';

const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  en,
  vi,
};

function detectInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore storage access issues
  }

  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('vi')) {
    return 'vi';
  }
  return 'en';
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: TranslationDictionary;
  translateApiError: (code?: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => detectInitialLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // ignore storage write issues
    }
  }, []);

  const t = DICTIONARIES[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.meta.pageTitle;
  }, [locale, t.meta.pageTitle]);

  const translateApiError = useCallback(
    (code?: string, fallback?: string) => {
      if (code && t.errors[code]) {
        return t.errors[code];
      }
      return fallback || t.verifier.requestFailed;
    },
    [t],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, t, translateApiError }),
    [locale, setLocale, t, translateApiError],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider.');
  }
  return ctx;
}
