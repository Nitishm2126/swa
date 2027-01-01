import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export type StatTone = 'default' | 'blue' | 'crimson' | 'gold' | 'green' | 'info';

const ICON_BG: Record<StatTone, string> = {
  default: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
  blue: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  info: 'bg-[var(--status-info-soft)] text-[var(--status-info)]',
  crimson: 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
  gold: 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]',
  green: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
};

const ACCENT_BAR: Record<StatTone, string> = {
  default: 'bg-[var(--border-strong)]',
  blue: 'bg-[var(--accent)]',
  info: 'bg-[var(--status-info)]',
  crimson: 'bg-[var(--status-danger)]',
  gold: 'bg-[var(--status-warn)]',
  green: 'bg-[var(--status-ok)]',
};

interface StatCardProps {
  label: string;
  value: string;
  note?: string;
  comparison?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  href?: string;
  /** Optional 0–100 ratio bar rendered directly from real metric data */
  progressPct?: number | null;
  progressTone?: StatTone;
}

export function StatCard({
  label,
  value,
  note,
  comparison,
  icon: Icon,
  tone = 'default',
  href,
  progressPct,
  progressTone,
}: StatCardProps) {
  const compactValue = value.length > 10;
  const barTone = progressTone ?? tone;

  const inner = (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-[var(--text-secondary)]">{label}</p>
          <p
            className={`mt-1.5 break-words font-mono-num font-semibold leading-tight text-[var(--text-primary)] ${
              compactValue ? 'text-lg sm:text-xl' : 'text-2xl sm:text-[26px]'
            }`}
          >
            {value}
          </p>
          {comparison && (
            <p className="mt-1 font-mono-num text-[12px] font-medium text-[var(--status-ok)]">
              {comparison}
            </p>
          )}
        </div>
        {Icon && (
          <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] ${ICON_BG[tone]}`}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}
      </div>

      {typeof progressPct === 'number' && Number.isFinite(progressPct) && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${ACCENT_BAR[barTone]}`}
            style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
          />
        </div>
      )}

      {(note || href) && (
        <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-tertiary)]">
          <span className="truncate leading-4">{note ?? 'Open module'}</span>
          {href && (
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-primary)]"
              aria-hidden="true"
            />
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group surface-card surface-card-interactive block h-full rounded-[12px] p-5 focus-visible:outline-2"
      >
        {inner}
      </Link>
    );
  }

  return <div className="surface-card h-full rounded-[12px] p-5">{inner}</div>;
}
