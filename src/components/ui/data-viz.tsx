import type { ReactNode } from 'react';

interface TableShellProps {
  children: ReactNode;
  className?: string;
}

export function TableShell({ children, className = '' }: TableShellProps) {
  return (
    <div
      className={`overflow-x-auto rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] ${className}`}
    >
      {children}
    </div>
  );
}

interface AttendanceRingProps {
  percentage: number | null;
  label?: string;
  size?: number;
}

export function AttendanceRing({
  percentage,
  label = 'Attendance',
  size = 84,
}: AttendanceRingProps) {
  const safePct =
    typeof percentage === 'number' && Number.isFinite(percentage)
      ? Math.max(0, Math.min(100, percentage))
      : null;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = safePct !== null ? circumference - (safePct / 100) * circumference : circumference;

  const strokeColor =
    safePct === null
      ? 'var(--border-strong)'
      : safePct >= 85
        ? 'var(--status-ok)'
        : safePct >= 70
          ? 'var(--brand-gold)'
          : 'var(--brand-crimson)';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        aria-label={`${label}: ${safePct ?? 'N/A'}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-muted)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-mono-num text-sm font-bold text-[var(--text-primary)]">
        {safePct !== null ? `${safePct}%` : '—'}
      </span>
    </div>
  );
}

interface MetricBarProps {
  label: string;
  valueLabel: string;
  percentage: number;
  tone?: 'blue' | 'green' | 'gold' | 'crimson';
}

const BAR_COLORS = {
  blue: 'bg-[var(--brand-blue)]',
  green: 'bg-[var(--status-ok)]',
  gold: 'bg-[var(--brand-gold)]',
  crimson: 'bg-[var(--brand-crimson)]',
} as const;

export function MetricBar({ label, valueLabel, percentage, tone = 'blue' }: MetricBarProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--text-secondary)]">{label}</span>
        <span className="font-mono-num font-bold text-[var(--text-primary)]">{valueLabel}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
        <div
          className={`h-full rounded-full ${BAR_COLORS[tone]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
