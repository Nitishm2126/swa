'use client';

import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import { useEffect } from 'react';

export type ToastTone = 'success' | 'warning' | 'danger' | 'info';

export interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

const BAR_COLORS: Record<ToastTone, string> = {
  success: 'bg-[var(--status-ok)]',
  warning: 'bg-[var(--status-warn)]',
  danger: 'bg-[var(--status-danger)]',
  info: 'bg-[var(--status-info)]',
};

const ICON_COLORS: Record<ToastTone, string> = {
  success: 'text-[var(--status-ok)]',
  warning: 'text-[var(--status-warn)]',
  danger: 'text-[var(--status-danger)]',
  info: 'text-[var(--status-info)]',
};

const ICONS = {
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: XCircle,
  info: Info,
} as const;

export function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), 5000);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const Icon = ICONS[toast.tone];

  return (
    <div
      role={toast.tone === 'danger' ? 'alert' : 'status'}
      className="relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 pl-4 shadow-[var(--shadow-modal)]"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${BAR_COLORS[toast.tone]}`}
      />
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLORS[toast.tone]}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[var(--text-primary)]">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <Toast toast={t} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}
