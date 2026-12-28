import { useEffect, useState } from 'react';
import { ApiDocsPanel } from './components/api-docs-panel';
import { ApiTokenBar } from './components/api-token-bar';
import { GeneratorPanel } from './components/generator-panel';
import { Header } from './components/header';
import { SavedVault } from './components/saved-vault';
import { VerifierPanel } from './components/verifier-panel';
import { fetchHealth, verifyApiTokenRequest } from './lib/api';
import {
  createSavedAccount,
  loadApiToken,
  loadSavedAccounts,
  persistApiToken,
  persistSavedAccounts,
} from './lib/storage';
import type { ActiveTab, SavedAccount } from './types/totp';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('generator');
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() =>
    loadSavedAccounts(),
  );
  const [apiToken, setApiToken] = useState<string>(() => loadApiToken());
  const [authRequired, setAuthRequired] = useState<boolean>(true);
  const [authStatus, setAuthStatus] = useState<'unknown' | 'valid' | 'invalid' | 'missing'>(
    () => (loadApiToken() ? 'unknown' : 'missing'),
  );
  const [showTokenPanel, setShowTokenPanel] = useState<boolean>(() => !loadApiToken());
  const [authRevision, setAuthRevision] = useState(0);

  useEffect(() => {
    persistSavedAccounts(savedAccounts);
  }, [savedAccounts]);

  // Check whether backend requires token auth and verify any stored token on load
  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const health = await fetchHealth();
        if (cancelled) return;
        setAuthRequired(health.authRequired);

        if (!health.authRequired) {
          setAuthStatus('valid');
          setShowTokenPanel(false);
          return;
        }

        const stored = loadApiToken();
        if (!stored) {
          setAuthStatus('missing');
          setShowTokenPanel(true);
          return;
        }

        try {
          await verifyApiTokenRequest(stored);
          if (!cancelled) {
            setAuthStatus('valid');
            setShowTokenPanel(false);
          }
        } catch {
          if (!cancelled) {
            setAuthStatus('invalid');
            setShowTokenPanel(true);
          }
        }
      } catch {
        // Backend unreachable; keep UI usable
      }
    }
    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveToken = (token: string, verified: boolean) => {
    persistApiToken(token);
    setApiToken(token);
    setAuthStatus(verified ? 'valid' : 'invalid');
    if (verified) {
      setShowTokenPanel(false);
      setAuthRevision((r) => r + 1);
    }
  };

  const handleClearToken = () => {
    persistApiToken('');
    setApiToken('');
    setAuthStatus('missing');
    setShowTokenPanel(true);
    setAuthRevision((r) => r + 1);
  };

  const handleSaveAccount = (label: string, input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setSavedAccounts((prev) => {
      if (prev.some((acc) => acc.input.trim() === trimmed)) return prev;
      return [createSavedAccount(label, trimmed), ...prev];
    });
  };

  const handleDeleteAccount = (id: string) => {
    setSavedAccounts((prev) => prev.filter((acc) => acc.id !== id));
  };

  const handleImportAccounts = (items: Array<{ label: string; input: string }>) => {
    setSavedAccounts((prev) => {
      const existing = new Set(prev.map((a) => a.input.trim()));
      const additions = items
        .filter((item) => !existing.has(item.input.trim()))
        .map((item) => createSavedAccount(item.label, item.input));
      return [...additions, ...prev];
    });
  };

  const handleClearAll = () => {
    setSavedAccounts([]);
  };

  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#111111]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        savedCount={savedAccounts.length}
        authRequired={authRequired}
        authStatus={authStatus}
        onToggleTokenPanel={() => setShowTokenPanel((v) => !v)}
      />

      {/* Editorial Hero Strip */}
      <div className="subtle-grid-bg border-b border-[#EAEAEA]">
        <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-12">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#787774]">
              RFC 6238 TOTP · Token Protected · Zero Database
            </p>
            <h1 className="mt-2.5 font-serif text-4xl leading-[1.08] tracking-[-0.025em] text-[#111111] sm:text-5xl">
              Generate 2FA authentication codes over Web UI &amp; REST API.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#787774]">
              Paste Base32 secret keys or <code className="font-mono text-[#111111]">otpauth://</code>{' '}
              URIs for live codes, or call{' '}
              <code className="rounded border border-[#EAEAEA] bg-white px-1.5 py-0.5 font-mono text-xs text-[#111111]">
                POST /api/totp/generate
              </code>{' '}
              from external systems using your API token.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        {authRequired && showTokenPanel && (
          <ApiTokenBar
            apiToken={apiToken}
            authStatus={authStatus}
            onSaveToken={handleSaveToken}
            onClearToken={handleClearToken}
          />
        )}

        {activeTab === 'generator' && (
          <GeneratorPanel
            savedAccounts={savedAccounts}
            onSaveAccount={handleSaveAccount}
            authRevision={authRevision}
          />
        )}

        {activeTab === 'saved' && (
          <SavedVault
            accounts={savedAccounts}
            onAdd={handleSaveAccount}
            onDelete={handleDeleteAccount}
            onImport={handleImportAccounts}
            onClearAll={handleClearAll}
            authRevision={authRevision}
          />
        )}

        {activeTab === 'verify' && <VerifierPanel />}

        {activeTab === 'api' && <ApiDocsPanel apiToken={apiToken} />}
      </main>

      <footer className="mt-12 border-t border-[#EAEAEA]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-xs text-[#787774] sm:px-8">
          <span>TAuthenticator — Stateless TOTP engine powered by Node.js crypto.</span>
          <span className="font-mono text-[11px]">
            SHA-1 · SHA-256 · SHA-512 · Token Auth Enabled
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
