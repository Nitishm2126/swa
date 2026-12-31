import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface AlertBannerProps {
  tone: 'success' | 'error' | 'info';
  children: ReactNode;
  className?: string;
}

const STYLES = {
  success: 'border-[var(--status-ok)]/35 bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
  error:
    'border-[var(--brand-crimson)]/35 bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]',
  info: 'border-[var(--brand-blue)]/35 bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]',
} as const;

export function AlertBanner({ tone, children, className = '' }: AlertBannerProps) {
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${STYLES[tone]} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
