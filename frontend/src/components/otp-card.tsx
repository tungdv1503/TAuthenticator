import { useState } from 'react';
import { BookmarkSimple, Check, Copy, Trash, WarningCircle } from '@phosphor-icons/react';
import { useI18n } from '../i18n/i18n-context';
import { formatOtpDisplay } from '../lib/api';
import type { BatchResultItem } from '../types/totp';
import { CountdownRing } from './countdown-ring';

interface OtpCardProps {
  item: BatchResultItem;
  nowMs: number;
  index: number;
  fallbackTitle: string;
  isSaved?: boolean;
  onSave?: () => void;
  onDelete?: () => void;
}

export function OtpCard({
  item,
  nowMs,
  index,
  fallbackTitle,
  isSaved = false,
  onSave,
  onDelete,
}: OtpCardProps) {
  const { t, translateApiError } = useI18n();
  const [copied, setCopied] = useState(false);

  if (!item.ok) {
    return (
      <div
        className="animate-enter rounded-[10px] border border-[#F3D5D7] bg-[#FDEBEC]/55 px-5 py-4"
        style={{ animationDelay: `${Math.min(index * 45, 280)}ms` }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <WarningCircle weight="bold" className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2F2D]" />
            <div>
              <p className="text-sm font-medium text-[#9F2F2D]">
                {item.label || fallbackTitle}
              </p>
              <p className="mt-0.5 text-xs text-[#9F2F2D]/85">
                {translateApiError(item.code, item.error)}
              </p>
            </div>
          </div>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="rounded-[6px] p-1.5 text-[#9F2F2D]/70 transition-colors hover:bg-[#FDEBEC] hover:text-[#9F2F2D]"
              title={t.otpCard.removeItemTooltip}
            >
              <Trash weight="bold" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  const remaining = Math.max(
    1,
    Math.min(item.period, Math.ceil((item.expiresAt - nowMs) / 1000)),
  );
  const title = item.label || item.issuer || fallbackTitle;
  const subtitle = item.issuer && item.label && item.issuer !== item.label ? item.issuer : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.token);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard permission denied
    }
  };

  return (
    <div
      className="animate-enter group rounded-[10px] border border-[#EAEAEA] bg-white px-4 py-3.5 transition-[box-shadow,border-color] duration-200 hover:border-[#DCDCDC] hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] sm:px-5 sm:py-4"
      style={{ animationDelay: `${Math.min(index * 45, 280)}ms` }}
    >
      <div className="flex items-center justify-between gap-3 sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <h3 className="truncate text-sm font-medium text-[#111111]">{title}</h3>
            {subtitle && (
              <span className="rounded-full bg-[#F7F6F3] px-2 py-0.5 text-[11px] font-medium text-[#787774]">
                {subtitle}
              </span>
            )}
            <span className="rounded-full bg-[#F7F6F3] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.05em] text-[#787774]">
              {item.algorithm} · {item.period}s
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="otp-tabular flex items-center gap-2 rounded-[6px] py-0.5 text-left font-mono text-[24px] font-semibold leading-none tracking-[0.04em] text-[#111111] transition-opacity hover:opacity-75 active:scale-[0.99] sm:text-[28px]"
              title={t.otpCard.clickToCopy}
            >
              <span>{formatOtpDisplay(item.token)}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.05em] transition-colors ${
                copied
                  ? 'bg-[#EDF3EC] text-[#346538]'
                  : 'bg-[#F7F6F3] text-[#787774] hover:bg-[#EFECE6] hover:text-[#111111]'
              }`}
            >
              {copied ? (
                <>
                  <Check weight="bold" className="h-3 w-3" />
                  {t.otpCard.copied}
                </>
              ) : (
                <>
                  <Copy weight="bold" className="h-3 w-3" />
                  {t.otpCard.copy}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <CountdownRing remaining={remaining} period={item.period} />

          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={isSaved}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-[6px] border transition-colors ${
                isSaved
                  ? 'border-[#D9E6D7] bg-[#EDF3EC] text-[#346538]'
                  : 'border-[#EAEAEA] bg-white text-[#787774] hover:border-[#D4D4D4] hover:text-[#111111]'
              }`}
              title={isSaved ? t.otpCard.savedTooltip : t.otpCard.saveTooltip}
            >
              <BookmarkSimple weight={isSaved ? 'fill' : 'bold'} className="h-4 w-4" />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#EAEAEA] bg-white text-[#787774] transition-colors hover:border-[#F3D5D7] hover:bg-[#FDEBEC] hover:text-[#9F2F2D]"
              title={t.otpCard.deleteTooltip}
            >
              <Trash weight="bold" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
