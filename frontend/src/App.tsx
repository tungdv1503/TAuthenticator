import { useEffect, useState } from "react";
import { GithubLogo } from "@phosphor-icons/react";
import { ApiDocsPanel } from "./components/api-docs-panel";
import { GeneratorPanel } from "./components/generator-panel";
import { Header } from "./components/header";
import { SavedVault } from "./components/saved-vault";
import { VerifierPanel } from "./components/verifier-panel";
import { useWebCooldown } from "./hooks/use-web-cooldown";
import { useI18n } from "./i18n/i18n-context";
import { fetchHealth } from "./lib/api";
import {
  createSavedAccount,
  loadSavedAccounts,
  persistSavedAccounts,
} from "./lib/storage";
import type { ActiveTab, SavedAccount } from "./types/totp";

export function App() {
  const { t } = useI18n();
  const { setCooldownSeconds } = useWebCooldown();
  const [activeTab, setActiveTab] = useState<ActiveTab>("generator");
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() =>
    loadSavedAccounts(),
  );

  useEffect(() => {
    persistSavedAccounts(savedAccounts);
  }, [savedAccounts]);

  // Sync configured web cooldown duration from server health endpoint
  useEffect(() => {
    let cancelled = false;
    fetchHealth()
      .then((health) => {
        if (!cancelled && typeof health.webCooldownSeconds === "number") {
          setCooldownSeconds(health.webCooldownSeconds);
        }
      })
      .catch(() => {
        // Fallback to default 15s
      });
    return () => {
      cancelled = true;
    };
  }, [setCooldownSeconds]);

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

  const handleImportAccounts = (
    items: Array<{ label: string; input: string }>,
  ) => {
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
    <div className="min-h-screen overflow-x-hidden bg-[#F7F6F3] text-[#111111]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        savedCount={savedAccounts.length}
      />

      {/* Editorial Hero Strip */}
      <div className="subtle-grid-bg border-b border-[#EAEAEA]">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#787774] sm:text-[11px]">
              {t.hero.eyebrow}
            </p>
            <h1 className="mt-2 font-serif text-[28px] leading-[1.15] tracking-[-0.02em] text-[#111111] sm:mt-2.5 sm:text-4xl md:text-5xl">
              {t.hero.title}
            </h1>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#787774] sm:mt-3 sm:text-sm">
              {t.hero.descriptionBeforeCode}{" "}
              <code className="rounded border border-[#EAEAEA] bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#111111] sm:text-xs">
                POST /api/totp/generate
              </code>{" "}
              {t.hero.descriptionMiddle}{" "}
              <code className="font-mono text-[#111111]">API_TOKEN</code>{" "}
              {t.hero.descriptionAfterCode}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
        {activeTab === "generator" && (
          <GeneratorPanel
            savedAccounts={savedAccounts}
            onSaveAccount={handleSaveAccount}
          />
        )}

        {activeTab === "saved" && (
          <SavedVault
            accounts={savedAccounts}
            onAdd={handleSaveAccount}
            onDelete={handleDeleteAccount}
            onImport={handleImportAccounts}
            onClearAll={handleClearAll}
          />
        )}

        {activeTab === "verify" && <VerifierPanel />}

        {activeTab === "api" && <ApiDocsPanel />}
      </main>

      <footer className="mt-10 border-t border-[#EAEAEA] sm:mt-12">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-[#787774] sm:px-8 sm:py-6">
          <span>{t.footer.left}</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px]">{t.footer.right}</span>
            <a
              href="https://github.com/tungdv1503/TAuthenticator"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#EAEAEA] bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#F7F6F3]"
            >
              <GithubLogo weight="bold" className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
