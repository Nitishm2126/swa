import type { ReactNode } from 'react';

export type BadgeTone =
  'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'green' | 'gold' | 'crimson' | 'blue';

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
  green: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
  warning: 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]',
  gold: 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]',
  danger: 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
  crimson: 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
  info: 'bg-[var(--status-info-soft)] text-[var(--status-info)]',
  blue: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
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
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 whitespace-nowrap ${
        mono ? 'font-mono-num' : ''
      } ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
