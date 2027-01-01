import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  tone?: 'neutral' | 'success';
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = 'neutral',
}: EmptyStateProps) {
  const iconWrap =
    tone === 'success'
      ? 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]'
      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]';

  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 px-6 py-10 text-center">
      {Icon && (
        <span
          className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full ${iconWrap}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <p className="text-[14px] font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="mt-1 max-w-sm text-[12px] leading-5 text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
