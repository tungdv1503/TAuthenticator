import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowsClockwise,
  ClockCountdown,
  DownloadSimple,
  HardDrives,
  MagnifyingGlass,
  Plus,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { useLiveTotpBatch } from '../hooks/use-live-totp-batch';
import { useWebCooldown } from '../hooks/use-web-cooldown';
import { useI18n } from '../i18n/i18n-context';
import type { SavedAccount } from '../types/totp';
import { OtpCard } from './otp-card';

interface SavedVaultProps {
  accounts: SavedAccount[];
  onAdd: (label: string, input: string) => void;
  onDelete: (id: string) => void;
  onImport: (items: Array<{ label: string; input: string }>) => void;
  onClearAll: () => void;
}

export function SavedVault({
  accounts,
  onAdd,
  onDelete,
  onImport,
  onClearAll,
}: SavedVaultProps) {
  const { t, translateApiError } = useI18n();
  const { isCoolingDown, remainingSeconds } = useWebCooldown();
  const [label, setLabel] = useState('');
  const [secretInput, setSecretInput] = useState('');
  const [query, setQuery] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoLoadedRef = useRef(false);

  const { results, loading, nowMs, error, fetchNow, clearResults } = useLiveTotpBatch();

  const entries = useMemo(
    () =>
      accounts.map((acc) => ({
        id: acc.id,
        label: acc.label,
        input: acc.input,
      })),
    [accounts],
  );

  // Auto-load saved accounts once on opening the tab if cooldown is not active
  useEffect(() => {
    if (autoLoadedRef.current || entries.length === 0 || isCoolingDown) return;
    autoLoadedRef.current = true;
    void fetchNow(entries);
  }, [entries, isCoolingDown, fetchNow]);

  useEffect(() => {
    if (accounts.length === 0) {
      clearResults();
    }
  }, [accounts.length, clearResults]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return results
      .map((item) => {
        const account = accounts.find((acc) => acc.id === item.id) ?? accounts[item.index];
        return { item, account };
      })
      .filter(({ account }) => {
        if (!account) return false;
        if (!q) return true;
        return (
          account.label.toLowerCase().includes(q) || account.input.toLowerCase().includes(q)
        );
      });
  }, [results, accounts, query]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretInput.trim()) return;
    onAdd(label.trim() || t.savedVault.defaultAccountName, secretInput.trim());
    setLabel('');
    setSecretInput('');
  };

  const handleRefresh = () => {
    if (entries.length === 0 || isCoolingDown) return;
    void fetchNow(entries);
  };

  const handleExport = () => {
    const payload = accounts.map(({ label: l, input }) => ({ label: l, input }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tauthenticator-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setImportFeedback(t.savedVault.importInvalidFormat);
        return;
      }
      const validItems = parsed.filter(
        (item): item is { label: string; input: string } =>
          typeof item?.input === 'string' && item.input.trim().length > 0,
      );
      onImport(
        validItems.map((item) => ({
          label:
            typeof item.label === 'string' && item.label.trim()
              ? item.label.trim()
              : t.savedVault.importedAccountName,
          input: item.input.trim(),
        })),
      );
      setImportFeedback(t.savedVault.importSuccess(validItems.length));
    } catch {
      setImportFeedback(t.savedVault.importParseError);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#EAEAEA] bg-[#FBF3DB]/55 px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-xs text-[#956400]">
          <HardDrives weight="bold" className="h-4 w-4 shrink-0" />
          <span>
            {t.savedVault.bannerBefore}
            <code className="font-mono">localStorage</code>
            {t.savedVault.bannerAfter}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#EAEAEA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F7F6F3]"
          >
            <UploadSimple weight="bold" className="h-3.5 w-3.5" />
            {t.savedVault.importJson}
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={accounts.length === 0}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#EAEAEA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F7F6F3] disabled:opacity-40"
          >
            <DownloadSimple weight="bold" className="h-3.5 w-3.5" />
            {t.savedVault.exportJson}
          </button>
        </div>
      </div>

      {importFeedback && <p className="text-xs text-[#787774]">{importFeedback}</p>}

      {/* Quick Add Form */}
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-[10px] border border-[#EAEAEA] bg-white p-4 sm:grid-cols-12 sm:p-5"
      >
        <div className="sm:col-span-4">
          <label className="block text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
            {t.savedVault.labelField}
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t.savedVault.labelPlaceholder}
            className="mt-1.5 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3 py-2.5 text-[15px] text-[#111111] placeholder:text-[#A8A6A1] focus:border-[#111111] focus:bg-white focus:outline-none sm:py-2 sm:text-xs"
          />
        </div>

        <div className="sm:col-span-6">
          <label className="block text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
            {t.savedVault.secretField}
          </label>
          <input
            type="text"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder="JBSWY3DPEHPK3PXP"
            required
            className="mt-1.5 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3 py-2.5 font-mono text-[15px] text-[#111111] placeholder:text-[#A8A6A1] focus:border-[#111111] focus:bg-white focus:outline-none sm:py-2 sm:text-xs"
          />
        </div>

        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#111111] px-4 py-2.5 text-xs font-medium text-white transition-transform hover:bg-[#2F3437] active:scale-[0.98] sm:py-2"
          >
            <Plus weight="bold" className="h-3.5 w-3.5" />
            {t.savedVault.saveButton}
          </button>
        </div>
      </form>

      {/* Search + Refresh + Clear */}
      {accounts.length > 0 && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <MagnifyingGlass
              weight="bold"
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#787774]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.savedVault.searchPlaceholder}
              className="w-full rounded-[6px] border border-[#EAEAEA] bg-white py-2 pr-3 pl-8 text-[15px] text-[#111111] placeholder:text-[#A8A6A1] focus:border-[#111111] focus:outline-none sm:py-1.5 sm:text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || isCoolingDown}
              className="otp-tabular inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[#111111] px-3 py-2 text-xs font-medium text-white transition-transform hover:bg-[#2F3437] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none sm:py-1.5"
            >
              {isCoolingDown ? (
                <>
                  <ClockCountdown weight="bold" className="h-3.5 w-3.5" />
                  {t.savedVault.waitCooldown(remainingSeconds)}
                </>
              ) : (
                <>
                  <ArrowsClockwise
                    weight="bold"
                    className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                  />
                  {t.savedVault.refreshCodes}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium text-[#9F2F2D] transition-colors hover:bg-[#FDEBEC]"
            >
              <Trash weight="bold" className="h-3.5 w-3.5" />
              {t.savedVault.clearAll}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-[10px] border border-[#F3D5D7] bg-[#FDEBEC] px-4 py-3 text-xs text-[#9F2F2D]">
          {translateApiError(error.code, error.message)}
        </div>
      )}

      {accounts.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#DCDCDC] bg-white/70 px-6 py-14 text-center">
          <p className="font-serif text-2xl text-[#111111]">{t.savedVault.emptyTitle}</p>
          <p className="mt-2 text-xs text-[#787774]">{t.savedVault.emptySubtitle}</p>
        </div>
      ) : filteredResults.length === 0 && results.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#DCDCDC] bg-white/70 px-6 py-10 text-center">
          <p className="text-xs text-[#787774]">{t.savedVault.notLoadedYet}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredResults.map(({ item, account }, idx) => (
            <OtpCard
              key={account?.id ?? item.index}
              item={item}
              nowMs={nowMs}
              index={idx}
              fallbackTitle={account?.label ?? t.savedVault.fallbackSaved(idx + 1)}
              onDelete={account ? () => onDelete(account.id) : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}
