import { useI18n } from '../i18n/i18n-context';

interface CountdownRingProps {
  remaining: number;
  period: number;
}

export function CountdownRing({ remaining, period }: CountdownRingProps) {
  const { t } = useI18n();
  const clamped = Math.max(0, Math.min(period, remaining));
  const progress = period > 0 ? clamped / period : 0;
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const isUrgent = clamped <= 5;

  return (
    <div
      className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center"
      title={t.otpCard.countdownTooltip(clamped, period)}
    >
      <svg className="-rotate-90 h-10 w-10" viewBox="0 0 36 36" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="#EAEAEA"
          strokeWidth="2.5"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke={isUrgent ? '#956400' : '#111111'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset,stroke] duration-200 ease-linear"
        />
      </svg>
      <span
        className={`otp-tabular absolute font-mono text-[11px] font-medium ${
          isUrgent ? 'text-[#956400]' : 'text-[#111111]'
        }`}
      >
        {clamped}
      </span>
    </div>
  );
}
