import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="bg-dot-grid flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/40 px-6 py-11 text-center">
      {Icon && (
        <span className="mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-muted)] shadow-xs">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <p className="font-display text-base font-extrabold text-[var(--text-primary)]">{title}</p>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
