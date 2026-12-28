import { useState } from 'react';
import {
  CheckCircle,
  Eye,
  EyeSlash,
  Key,
  LockSimple,
  SignOut,
  WarningCircle,
} from '@phosphor-icons/react';
import { useI18n } from '../i18n/i18n-context';
import { ApiError, verifyApiTokenRequest } from '../lib/api';

interface ApiTokenBarProps {
  apiToken: string;
  authStatus: 'unknown' | 'valid' | 'invalid' | 'missing';
  onSaveToken: (token: string, verified: boolean) => void;
  onClearToken: () => void;
}

export function ApiTokenBar({
  apiToken,
  authStatus,
  onSaveToken,
  onClearToken,
}: ApiTokenBarProps) {
  const { t, translateApiError } = useI18n();
  const [draft, setDraft] = useState(apiToken);
  const [reveal, setReveal] = useState(false);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;

    setChecking(true);
    setFeedback(null);
    try {
      await verifyApiTokenRequest(cleaned);
      onSaveToken(cleaned, true);
      setFeedback({ type: 'ok', text: t.tokenBar.verifiedSuccess });
    } catch (err) {
      onSaveToken(cleaned, false);
      const message =
        err instanceof ApiError
          ? translateApiError(err.code, err.message)
          : t.tokenBar.invalidDefault;
      setFeedback({ type: 'err', text: message });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mb-6 rounded-[10px] border border-[#EAEAEA] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#F7F6F3] text-[#111111]">
            <LockSimple weight="bold" className="h-3.5 w-3.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#111111]">{t.tokenBar.title}</h2>
            <p className="mt-0.5 text-xs text-[#787774]">
              {t.tokenBar.descriptionBeforeCode}{' '}
              <code className="font-mono text-[#111111]">API_TOKEN</code>{' '}
              {t.tokenBar.descriptionMiddle}{' '}
              <code className="font-mono text-[#111111]">.env</code>{' '}
              {t.tokenBar.descriptionAfterCode}
            </p>
          </div>
        </div>

        {apiToken && (
          <button
            type="button"
            onClick={() => {
              setDraft('');
              setFeedback(null);
              onClearToken();
            }}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#EAEAEA] px-2.5 py-1.5 text-xs font-medium text-[#9F2F2D] transition-colors hover:bg-[#FDEBEC]"
          >
            <SignOut weight="bold" className="h-3.5 w-3.5" />
            {t.tokenBar.removeToken}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Key
            weight="bold"
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#787774]"
          />
          <input
            type={reveal ? 'text' : 'password'}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="tauth_..."
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] py-2 pr-9 pl-8 font-mono text-xs text-[#111111] placeholder:text-[#A8A6A1] focus:border-[#111111] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#787774] hover:text-[#111111]"
            title={reveal ? t.tokenBar.hideToken : t.tokenBar.showToken}
          >
            {reveal ? (
              <EyeSlash weight="bold" className="h-3.5 w-3.5" />
            ) : (
              <Eye weight="bold" className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <button
          type="submit"
          disabled={checking || !draft.trim()}
          className="inline-flex items-center justify-center rounded-[6px] bg-[#111111] px-4 py-2 text-xs font-medium text-white transition-transform hover:bg-[#2F3437] active:scale-[0.98] disabled:opacity-45"
        >
          {checking ? t.tokenBar.checking : t.tokenBar.verifyAndConnect}
        </button>
      </form>

      {feedback && (
        <div
          className={`mt-3 flex items-center gap-2 rounded-[6px] px-3 py-2 text-xs ${
            feedback.type === 'ok'
              ? 'bg-[#EDF3EC] text-[#346538]'
              : 'bg-[#FDEBEC] text-[#9F2F2D]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle weight="fill" className="h-4 w-4 shrink-0" />
          ) : (
            <WarningCircle weight="fill" className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {!feedback && authStatus === 'invalid' && (
        <p className="mt-2.5 text-xs text-[#9F2F2D]">{t.tokenBar.savedRejected}</p>
      )}
    </div>
  );
}
