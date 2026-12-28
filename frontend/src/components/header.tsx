import {
  BookmarkSimple,
  CheckCircle,
  Code,
  Key,
  LockKey,
  LockKeyOpen,
  ShieldCheck,
} from '@phosphor-icons/react';
import type { ActiveTab } from '../types/totp';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  savedCount: number;
  authRequired: boolean;
  authStatus: 'unknown' | 'valid' | 'invalid' | 'missing';
  onToggleTokenPanel: () => void;
}

const TABS: Array<{ id: ActiveTab; label: string; icon: typeof Key }> = [
  { id: 'generator', label: 'Generator', icon: Key },
  { id: 'saved', label: 'Saved Local', icon: BookmarkSimple },
  { id: 'verify', label: 'Verify', icon: CheckCircle },
  { id: 'api', label: 'REST API', icon: Code },
];

export function Header({
  activeTab,
  onTabChange,
  savedCount,
  authRequired,
  authStatus,
  onToggleTokenPanel,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#EAEAEA] bg-[#F7F6F3]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#EAEAEA] bg-white text-[#111111]">
            <ShieldCheck weight="bold" className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-serif text-[26px] leading-none tracking-[-0.02em] text-[#111111]">
              TAuthenticator
            </span>
            <span className="hidden rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[#346538] md:inline-block">
              Stateless · No DB
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex items-center gap-1 rounded-[8px] border border-[#EAEAEA] bg-white p-1">
            {TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#111111] text-white'
                      : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#111111]'
                  }`}
                >
                  <Icon weight="bold" className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {id === 'saved' && savedCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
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

          {authRequired && (
            <button
              type="button"
              onClick={onToggleTokenPanel}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.05em] transition-colors ${
                authStatus === 'valid'
                  ? 'bg-[#EDF3EC] text-[#346538] hover:bg-[#DFECDD]'
                  : authStatus === 'invalid'
                    ? 'bg-[#FDEBEC] text-[#9F2F2D] hover:bg-[#FADADD]'
                    : 'bg-[#FBF3DB] text-[#956400] hover:bg-[#F5E8C0]'
              }`}
              title="Configure API access token"
            >
              {authStatus === 'valid' ? (
                <>
                  <LockKeyOpen weight="bold" className="h-3.5 w-3.5" />
                  <span>Token Active</span>
                </>
              ) : (
                <>
                  <LockKey weight="bold" className="h-3.5 w-3.5" />
                  <span>{authStatus === 'invalid' ? 'Invalid Token' : 'Set Token'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
