import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

export type StatTone = 'default' | 'blue' | 'crimson' | 'gold' | 'green';

const ICON_BG: Record<StatTone, string> = {
  default: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
  blue: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]',
  crimson: 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]',
  gold: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]',
  green: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
};

interface StatCardProps {
  label: string;
  value: string;
  note?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  href?: string;
}

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tone = 'default',
  href,
}: StatCardProps) {
  const inner = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--text-muted)]">
          {label}
        </p>
        <p className="mt-2 truncate font-mono-num text-2xl font-bold text-[var(--text-primary)]">
          {value}
        </p>
        {note && <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{note}</p>}
      </div>
      {Icon && (
        <span
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ICON_BG[tone]}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="surface-card surface-card-interactive block rounded-2xl p-5 focus-visible:outline-2"
      >
        {inner}
      </Link>
    );
  }

  return <div className="surface-card rounded-2xl p-5">{inner}</div>;
}
