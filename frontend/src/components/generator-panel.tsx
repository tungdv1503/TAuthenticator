import { useMemo, useState } from 'react';
import {
  ArrowsClockwise,
  Check,
  ClockCountdown,
  Copy,
  Eraser,
  Eye,
  EyeSlash,
  Key,
  SlidersHorizontal,
  Sparkle,
} from '@phosphor-icons/react';
import { useLiveTotpBatch } from '../hooks/use-live-totp-batch';
import { useWebCooldown } from '../hooks/use-web-cooldown';
import { useI18n } from '../i18n/i18n-context';
import type { SavedAccount, TotpAlgorithm, TotpSettings } from '../types/totp';
import { OtpCard } from './otp-card';

const SAMPLE_INPUT = [
  'GitHub Personal | JBSWY3DPEHPK3PXP',
  'otpauth://totp/Cloudflare:ops@northwind.dev?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Cloudflare',
].join('\n');

interface GeneratorPanelProps {
  savedAccounts: SavedAccount[];
  onSaveAccount: (label: string, rawInput: string) => void;
}

export function GeneratorPanel({ savedAccounts, onSaveAccount }: GeneratorPanelProps) {
  const { t, translateApiError } = useI18n();
  const { cooldownSeconds, remainingSeconds, isCoolingDown } = useWebCooldown();

  const [rawText, setRawText] = useState('');
  const [generatedLines, setGeneratedLines] = useState<string[]>([]);
  const [maskInput, setMaskInput] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [settings, setSettings] = useState<TotpSettings>({
    digits: 6,
    period: 30,
    algorithm: 'SHA1',
  });

  const lines = useMemo(
    () =>
      rawText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
    [rawText],
  );

  const apiOverrides = useMemo(() => {
    const overrides: Partial<TotpSettings> = {};
    if (settings.digits !== 6) overrides.digits = settings.digits;
    if (settings.period !== 30) overrides.period = settings.period;
    if (settings.algorithm !== 'SHA1') overrides.algorithm = settings.algorithm;
    return overrides;
  }, [settings]);

  const { results, loading, error, nowMs, fetchNow, clearResults } = useLiveTotpBatch();

  const savedInputSet = useMemo(
    () => new Set(savedAccounts.map((acc) => acc.input.trim())),
    [savedAccounts],
  );

  const validResults = results.filter((r) => r.ok);

  const triggerGenerate = (targetLines: string[] = lines) => {
    if (targetLines.length === 0) {
      setGeneratedLines([]);
      clearResults();
      return;
    }
    setGeneratedLines(targetLines);
    void fetchNow(
      targetLines.map((input) => ({ input })),
      apiOverrides,
    );
  };

  const handleLoadDemo = () => {
    setRawText(SAMPLE_INPUT);
    if (!isCoolingDown) {
      const sampleLines = SAMPLE_INPUT.split('\n');
      triggerGenerate(sampleLines);
    }
  };

  const handleClear = () => {
    setRawText('');
    setGeneratedLines([]);
    clearResults();
  };

  const handleCopyAll = async () => {
    if (validResults.length === 0) return;
    const text = validResults
      .map((item) => (item.label ? `${item.label} | ${item.token}` : item.token))
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1500);
    } catch {
      // Clipboard denied
    }
  };

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left column: Secret Input */}
      <div className="lg:col-span-5">
        <div className="rounded-[10px] border border-[#EAEAEA] bg-white p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#111111]">
                {t.generator.inputTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#787774]">
                {t.generator.inputHintBefore}{' '}
                <code className="font-mono">Label | Secret</code> {t.generator.inputHintOr}{' '}
                <code className="font-mono">otpauth://</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMaskInput((v) => !v)}
              className="rounded-[6px] border border-[#EAEAEA] p-1.5 text-[#787774] transition-colors hover:bg-[#F7F6F3] hover:text-[#111111]"
              title={maskInput ? t.generator.revealSecrets : t.generator.maskSecrets}
            >
              {maskInput ? (
                <Eye weight="bold" className="h-4 w-4" />
              ) : (
                <EyeSlash weight="bold" className="h-4 w-4" />
              )}
            </button>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isCoolingDown && lines.length > 0) {
                e.preventDefault();
                triggerGenerate();
              }
            }}
            rows={6}
            spellCheck={false}
            autoComplete="off"
            placeholder={'JBSWY3DPEHPK3PXP\nGitHub | GEZDGNBVGY3TQOJQ\notpauth://totp/...'}
            className={`mt-4 w-full resize-y rounded-[8px] border border-[#EAEAEA] bg-[#FBFBFA] p-3.5 font-mono text-[15px] leading-relaxed text-[#111111] placeholder:text-[#A8A6A1] focus:border-[#111111] focus:bg-white focus:outline-none sm:text-xs ${
              maskInput ? 'blur-[4px] focus:blur-none' : ''
            }`}
          />

          <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => triggerGenerate()}
                disabled={loading || isCoolingDown || lines.length === 0}
                className="otp-tabular inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#111111] px-3.5 py-2.5 text-xs font-medium text-white transition-transform hover:bg-[#2F3437] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:py-2"
              >
                {isCoolingDown ? (
                  <>
                    <ClockCountdown weight="bold" className="h-3.5 w-3.5" />
                    {t.generator.waitCooldown(remainingSeconds)}
                  </>
                ) : (
                  <>
                    <Key weight="bold" className="h-3.5 w-3.5" />
                    {loading ? t.generator.generating : t.generator.generateButton}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleLoadDemo}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-[#EAEAEA] bg-white px-3 py-2 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F7F6F3] sm:flex-none"
              >
                <Sparkle weight="bold" className="h-3.5 w-3.5" />
                {t.generator.loadDemo}
              </button>

              <button
                type="button"
                onClick={() => setShowOptions((v) => !v)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] border px-2.5 py-2 text-xs font-medium transition-colors sm:flex-none ${
                  showOptions
                    ? 'border-[#111111] bg-[#F7F6F3] text-[#111111]'
                    : 'border-[#EAEAEA] bg-white text-[#787774] hover:text-[#111111]'
                }`}
              >
                <SlidersHorizontal weight="bold" className="h-3.5 w-3.5" />
                {t.generator.options}
              </button>
            </div>

            {rawText.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center justify-center gap-1 rounded-[6px] px-2 py-1.5 text-xs font-medium text-[#787774] transition-colors hover:bg-[#F7F6F3] hover:text-[#111111]"
              >
                <Eraser weight="bold" className="h-3.5 w-3.5" />
                {t.generator.clear}
              </button>
            )}
          </div>

          {showOptions && (
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EAEAEA] pt-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                  {t.generator.digits}
                </span>
                <select
                  value={settings.digits}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, digits: Number(e.target.value) as 6 | 7 | 8 }))
                  }
                  className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-2.5 py-2 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:outline-none sm:py-1.5 sm:text-xs"
                >
                  <option value={6}>{t.generator.digitsOption(6)}</option>
                  <option value={7}>{t.generator.digitsOption(7)}</option>
                  <option value={8}>{t.generator.digitsOption(8)}</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                  {t.generator.period}
                </span>
                <select
                  value={settings.period}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, period: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-2.5 py-2 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:outline-none sm:py-1.5 sm:text-xs"
                >
                  <option value={30}>{t.generator.periodOption(30)}</option>
                  <option value={60}>{t.generator.periodOption(60)}</option>
                  <option value={15}>{t.generator.periodOption(15)}</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                  {t.generator.hash}
                </span>
                <select
                  value={settings.algorithm}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, algorithm: e.target.value as TotpAlgorithm }))
                  }
                  className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-2.5 py-2 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:outline-none sm:py-1.5 sm:text-xs"
                >
                  <option value="SHA1">SHA-1</option>
                  <option value="SHA256">SHA-256</option>
                  <option value="SHA512">SHA-512</option>
                </select>
              </label>
            </div>
          )}

          <p className="mt-4 border-t border-[#EAEAEA] pt-3.5 text-[11px] leading-relaxed text-[#787774]">
            {t.generator.privacyNoteBefore}{' '}
            <code className="rounded bg-[#F7F6F3] px-1 py-0.5 font-mono text-[#111111]">
              Cache-Control: no-store
            </code>{' '}
            {t.generator.privacyNoteAfter(cooldownSeconds)}
          </p>
        </div>
      </div>

      {/* Right column: Live Generated Codes */}
      <div className="lg:col-span-7">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#111111]">
              {t.generator.outputTitle}
            </h2>
            {results.length > 0 && (
              <span className="rounded-full bg-[#E1F3FE] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#1F6C9F]">
                {validResults.length}/{results.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {validResults.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => triggerGenerate()}
                  disabled={loading || isCoolingDown}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#EAEAEA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#787774] transition-colors hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-45"
                  title={t.generator.syncTooltip}
                >
                  <ArrowsClockwise
                    weight="bold"
                    className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                  />
                  {isCoolingDown ? t.generator.waitCooldown(remainingSeconds) : t.generator.sync}
                </button>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                    copiedAll
                      ? 'border-[#D9E6D7] bg-[#EDF3EC] text-[#346538]'
                      : 'border-[#EAEAEA] bg-white text-[#111111] hover:bg-[#F7F6F3]'
                  }`}
                >
                  {copiedAll ? (
                    <>
                      <Check weight="bold" className="h-3.5 w-3.5" />
                      {t.generator.copiedAll}
                    </>
                  ) : (
                    <>
                      <Copy weight="bold" className="h-3.5 w-3.5" />
                      {t.generator.copyAll}
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-[10px] border border-[#F3D5D7] bg-[#FDEBEC] px-4 py-3 text-xs text-[#9F2F2D]">
            {translateApiError(error.code, error.message)}
          </div>
        )}

        {results.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[10px] border border-dashed border-[#DCDCDC] bg-white/70 px-6 py-12 text-center">
            <p className="font-serif text-2xl text-[#111111]">
              {lines.length > 0 ? t.generator.pendingChangesHint : t.generator.emptyTitle}
            </p>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#787774]">
              {t.generator.emptyDescriptionBefore}{' '}
              <code className="font-mono text-[#111111]">otpauth://totp/</code>{' '}
              {t.generator.emptyDescriptionAfter}
            </p>
            {lines.length === 0 && (
              <button
                type="button"
                onClick={handleLoadDemo}
                className="mt-5 rounded-[6px] border border-[#EAEAEA] bg-white px-3.5 py-2 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F7F6F3]"
              >
                {t.generator.trySample}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((item, idx) => {
              const rawLine = generatedLines[item.index] ?? '';
              const defaultLabel = item.ok
                ? item.label || item.issuer || t.generator.fallbackAccount(idx + 1)
                : t.generator.fallbackLine(idx + 1);
              const alreadySaved = savedInputSet.has(rawLine);

              return (
                <OtpCard
                  key={`${item.index}-${rawLine.slice(0, 16)}`}
                  item={item}
                  nowMs={nowMs}
                  index={idx}
                  fallbackTitle={t.generator.fallbackSecret(idx + 1)}
                  isSaved={alreadySaved}
                  onSave={
                    item.ok
                      ? () => onSaveAccount(defaultLabel, rawLine)
                      : undefined
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
