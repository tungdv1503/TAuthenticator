import { useState } from 'react';
import { CheckCircle, ClockCountdown, ShieldCheck, XCircle } from '@phosphor-icons/react';
import { useWebCooldown } from '../hooks/use-web-cooldown';
import { useI18n } from '../i18n/i18n-context';
import { ApiError, verifyWebTotpCode } from '../lib/api';
import type { TotpAlgorithm, VerifyResponse } from '../types/totp';

export function VerifierPanel() {
  const { t, translateApiError } = useI18n();
  const { isCoolingDown, remainingSeconds, startCooldown } = useWebCooldown();

  const [input, setInput] = useState('JBSWY3DPEHPK3PXP');
  const [token, setToken] = useState('');
  const [windowSteps, setWindowSteps] = useState(1);
  const [digits, setDigits] = useState(6);
  const [period, setPeriod] = useState(30);
  const [algorithm, setAlgorithm] = useState<TotpAlgorithm>('SHA1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCoolingDown) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await verifyWebTotpCode({
        input,
        token,
        window: windowSteps,
        digits,
        period,
        algorithm,
      });
      startCooldown(response.nextAllowedAt);
      setResult(response);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'WEB_COOLDOWN') {
          startCooldown(err.nextAllowedAt, err.retryAfterSeconds);
        }
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          message: err instanceof Error ? err.message : t.verifier.requestFailed,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl">
      <div className="rounded-[10px] border border-[#EAEAEA] bg-white p-4 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111111]">{t.verifier.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#787774]">
              {t.verifier.descriptionBefore}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[#E1F3FE] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#1F6C9F]">
            RFC 6238
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
              {t.verifier.secretField}
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              required
              placeholder="JBSWY3DPEHPK3PXP"
              className="mt-1.5 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3.5 py-2.5 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none sm:text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                {t.verifier.codeField}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
                placeholder="123456"
                className="otp-tabular mt-1.5 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3.5 py-2.5 font-mono text-base tracking-[0.12em] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                {t.verifier.driftField}
              </label>
              <select
                value={windowSteps}
                onChange={(e) => setWindowSteps(Number(e.target.value))}
                className="mt-1.5 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3 py-2.5 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:outline-none sm:text-xs"
              >
                <option value={0}>{t.verifier.driftExact}</option>
                <option value={1}>{t.verifier.driftRecommended}</option>
                <option value={2}>{t.verifier.driftSteps(2)}</option>
                <option value={3}>{t.verifier.driftSteps(3)}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                {t.verifier.digits}
              </span>
              <select
                value={digits}
                onChange={(e) => setDigits(Number(e.target.value))}
                className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-2.5 py-2 font-mono text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value={6}>6</option>
                <option value={7}>7</option>
                <option value={8}>8</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                {t.verifier.period}
              </span>
              <select
                value={period}
                onChange={(e) => setPeriod(Number(e.target.value))}
                className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-2.5 py-2 font-mono text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value={30}>30s</option>
                <option value={60}>60s</option>
                <option value={15}>15s</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                {t.verifier.hash}
              </span>
              <select
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value as TotpAlgorithm)}
                className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-2.5 py-2 font-mono text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value="SHA1">SHA-1</option>
                <option value="SHA256">SHA-256</option>
                <option value="SHA512">SHA-512</option>
              </select>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || isCoolingDown}
            className="otp-tabular inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#111111] px-4 py-2.5 text-xs font-medium text-white transition-transform hover:bg-[#2F3437] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
          >
            {isCoolingDown ? (
              <>
                <ClockCountdown weight="bold" className="h-4 w-4" />
                {t.verifier.waitCooldown(remainingSeconds)}
              </>
            ) : (
              <>
                <ShieldCheck weight="bold" className="h-4 w-4" />
                {loading ? t.verifier.verifying : t.verifier.verifyButton}
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="mt-5 rounded-[8px] border border-[#F3D5D7] bg-[#FDEBEC] px-4 py-3 text-xs text-[#9F2F2D]">
            {translateApiError(error.code, error.message)}
          </div>
        )}

        {result && (
          <div
            className={`mt-5 flex items-center gap-3 rounded-[8px] border px-4 py-3.5 ${
              result.valid
                ? 'border-[#D3E5D1] bg-[#EDF3EC] text-[#346538]'
                : 'border-[#F3D5D7] bg-[#FDEBEC] text-[#9F2F2D]'
            }`}
          >
            {result.valid ? (
              <CheckCircle weight="fill" className="h-5 w-5 shrink-0" />
            ) : (
              <XCircle weight="fill" className="h-5 w-5 shrink-0" />
            )}
            <div className="text-xs">
              <p className="font-semibold">
                {result.valid ? t.verifier.validTitle : t.verifier.invalidTitle}
              </p>
              <p className="mt-0.5 opacity-85">
                {result.valid
                  ? result.delta === 0
                    ? t.verifier.deltaCurrent
                    : t.verifier.deltaAdjacent(
                        result.delta && result.delta > 0
                          ? `+${result.delta}`
                          : String(result.delta),
                      )
                  : t.verifier.invalidDetail}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
