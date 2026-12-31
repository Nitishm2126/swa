import type { ReactNode } from 'react';

interface FormFieldProps {
  id?: string;
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function FormField({ id, label, hint, required, className = '', children }: FormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
        >
          {label}
          {required && <span className="ml-0.5 text-[var(--brand-crimson)]">*</span>}
        </label>
        {hint && <span className="text-[11px] text-[var(--text-muted)]">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
