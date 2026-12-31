import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export type StatTone = 'default' | 'blue' | 'crimson' | 'gold' | 'green';

const ICON_BG: Record<StatTone, string> = {
  default: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)]',
  blue: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] dark:text-[#93c5fd] border-[var(--brand-blue)]/20',
  crimson:
    'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)] border-[var(--brand-crimson)]/20',
  gold: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border-[var(--brand-gold)]/20',
  green: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)] border-[var(--status-ok)]/20',
};

const ACCENT_BAR: Record<StatTone, string> = {
  default: 'bg-[var(--border-strong)]',
  blue: 'bg-[var(--brand-blue)]',
  crimson: 'bg-[var(--brand-crimson)]',
  gold: 'bg-[var(--brand-gold)]',
  green: 'bg-[var(--status-ok)]',
};

interface StatCardProps {
  label: string;
  value: string;
  note?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  href?: string;
  /** Optional 0–100 ratio bar rendered directly from real metric data */
  progressPct?: number | null;
}

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tone = 'default',
  href,
  progressPct,
}: StatCardProps) {
  const compactValue = value.length > 10;

  const inner = (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {label}
          </p>
          <p
            className={`mt-2 break-words font-mono-num font-bold leading-snug text-[var(--text-primary)] ${
              compactValue ? 'text-base sm:text-lg' : 'text-2xl sm:text-[26px]'
            }`}
          >
            {value}
          </p>
        </div>
        {Icon && (
          <span
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${ICON_BG[tone]}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
      </div>

      {typeof progressPct === 'number' && Number.isFinite(progressPct) && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${ACCENT_BAR[tone]}`}
            style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
          />
        </div>
      )}

      {(note || href) && (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-rule)]/75 pt-2.5 text-xs text-[var(--text-secondary)]">
          <span className="leading-snug">{note ?? 'Open module'}</span>
          {href && (
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text-primary)]"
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
        className="group surface-card surface-card-interactive block h-full rounded-2xl p-5 focus-visible:outline-2"
      >
        {inner}
      </Link>
    );
  }

  return <div className="surface-card h-full rounded-2xl p-5">{inner}</div>;
}
