import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'blue' | 'crimson' | 'gold' | 'green';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)]',
  blue: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] dark:text-[#93c5fd] border-[var(--brand-blue)]/25',
  crimson:
    'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)] border-[var(--brand-crimson)]/25',
  gold: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border-[var(--brand-gold)]/25',
  green: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)] border-[var(--status-ok)]/25',
};

interface BadgeProps {
  tone?: BadgeTone;
  mono?: boolean;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

export function Badge({
  tone = 'neutral',
  mono = false,
  dot = false,
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap tracking-wide ${
        mono ? 'font-mono-num' : ''
      } ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
