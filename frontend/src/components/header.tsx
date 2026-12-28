import {
  BookmarkSimple,
  CheckCircle,
  ClockCountdown,
  Code,
  GlobeSimple,
  Key,
  ShieldCheck,
} from '@phosphor-icons/react';
import { useWebCooldown } from '../hooks/use-web-cooldown';
import { useI18n } from '../i18n/i18n-context';
import type { ActiveTab } from '../types/totp';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  savedCount: number;
}

const TAB_ICONS: Array<{ id: ActiveTab; icon: typeof Key }> = [
  { id: 'generator', icon: Key },
  { id: 'saved', icon: BookmarkSimple },
  { id: 'verify', icon: CheckCircle },
  { id: 'api', icon: Code },
];

export function Header({ activeTab, onTabChange, savedCount }: HeaderProps) {
  const { locale, setLocale, t } = useI18n();
  const { isCoolingDown, remainingSeconds } = useWebCooldown();

  return (
    <header className="sticky top-0 z-20 border-b border-[#EAEAEA] bg-[#F7F6F3]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:px-8 sm:py-4 md:flex-row md:items-center md:justify-between">
        {/* Top Row on Mobile: Brand + Language/Cooldown */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#EAEAEA] bg-white text-[#111111]">
              <ShieldCheck weight="bold" className="h-4 w-4" />
            </div>
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="truncate font-serif text-[23px] leading-none tracking-[-0.02em] text-[#111111] sm:text-[25px]">
                TAuthenticator
              </span>
              <span className="hidden rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[#346538] lg:inline-block">
                {t.header.statelessBadge}
              </span>
            </div>
          </div>

          {/* Mobile-only right controls (hidden on md+, shown in desktop cluster below) */}
          <div className="flex items-center gap-1.5 md:hidden">
            {isCoolingDown && (
              <span
                className="otp-tabular inline-flex items-center gap-1 rounded-full bg-[#FBF3DB] px-2 py-1 font-mono text-[10px] font-medium text-[#956400]"
                title={t.header.cooldownTooltip(remainingSeconds)}
              >
                <ClockCountdown weight="bold" className="h-3 w-3" />
                {remainingSeconds}s
              </span>
            )}
            <div
              className="inline-flex items-center rounded-[7px] border border-[#EAEAEA] bg-white p-0.5"
              role="group"
              aria-label={t.header.languageLabel}
            >
              {(['vi', 'en'] as const).map((lang) => {
                const active = locale === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLocale(lang)}
                    className={`rounded-[5px] px-2 py-1 font-mono text-[11px] font-medium uppercase transition-colors ${
                      active
                        ? 'bg-[#111111] text-white'
                        : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#111111]'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Navigation + Desktop Right Controls */}
        <div className="flex items-center gap-2">
          <nav className="grid w-full grid-cols-4 gap-1 rounded-[8px] border border-[#EAEAEA] bg-white p-1 md:flex md:w-auto md:items-center">
            {TAB_ICONS.map(({ id, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`relative inline-flex flex-col items-center justify-center gap-0.5 rounded-[6px] px-1.5 py-1.5 text-[11px] font-medium transition-colors sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                    isActive
                      ? 'bg-[#111111] text-white'
                      : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#111111]'
                  }`}
                >
                  <Icon weight="bold" className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.header.tabs[id]}</span>
                  {id === 'saved' && savedCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 font-mono text-[10px] leading-tight max-sm:absolute max-sm:top-1 max-sm:right-1 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-[#F7F6F3] text-[#111111]'
                      }`}
                    >
                      {savedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop Language Switcher + Cooldown Badge */}
          <div
            className="hidden items-center rounded-[8px] border border-[#EAEAEA] bg-white p-1 md:inline-flex"
            role="group"
            aria-label={t.header.languageLabel}
            title={t.header.languageLabel}
          >
            <GlobeSimple weight="bold" className="mx-1.5 h-3.5 w-3.5 text-[#787774]" />
            {(['vi', 'en'] as const).map((lang) => {
              const active = locale === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  className={`rounded-[5px] px-2 py-1 font-mono text-[11px] font-medium uppercase transition-colors ${
                    active
                      ? 'bg-[#111111] text-white'
                      : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#111111]'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>

          {isCoolingDown && (
            <span
              className="otp-tabular hidden items-center gap-1.5 rounded-full bg-[#FBF3DB] px-2.5 py-1 font-mono text-[11px] font-medium text-[#956400] md:inline-flex"
              title={t.header.cooldownTooltip(remainingSeconds)}
            >
              <ClockCountdown weight="bold" className="h-3.5 w-3.5" />
              {t.header.cooldownBadge(remainingSeconds)}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
