'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger-outline' | 'danger-solid';

export type ButtonSize = 'compact' | 'default' | 'touch';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent-btn)] text-[var(--accent-btn-fg)] border border-[var(--border-strong)] hover:bg-[var(--accent-btn-hover)]',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-hover)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
  'danger-outline':
    'bg-transparent text-[var(--status-danger)] border border-[var(--status-danger)]/45 hover:bg-[var(--status-danger-soft)]',
  'danger-solid': 'bg-[var(--status-danger)] text-white border border-transparent hover:opacity-90',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  compact: 'h-9 px-3.5 text-sm',
  default: 'h-10 px-4 text-sm',
  touch: 'h-11 px-4 text-sm',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'default',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`portal-btn relative ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      <span
        className={`inline-flex items-center justify-center gap-2 ${loading ? 'opacity-0' : ''}`}
      >
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 inline-flex items-center justify-center">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span className="sr-only">Loading</span>
        </span>
      )}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  variant?: 'secondary' | 'ghost' | 'danger-outline';
  size?: 'sm' | 'md';
  children: ReactNode;
}

export function IconButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  return (
    <button
      type={type}
      className={`portal-btn ${dim} p-0 ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonGroup({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="group"
      className={`inline-flex items-center [&>*]:rounded-none [&>*:first-child]:rounded-l-[8px] [&>*:last-child]:rounded-r-[8px] [&>*:not(:first-child)]:-ml-px ${className}`}
    >
      {children}
    </div>
  );
}
