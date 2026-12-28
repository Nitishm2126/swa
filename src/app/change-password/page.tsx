'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { changePasswordSchema } from '@/lib/validation';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = changePasswordSchema.safeParse({ newPassword, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your new password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json()) as { ok?: boolean; redirectTo?: string; error?: string };
      if (!res.ok || !data.redirectTo) {
        setError(data.error || 'Could not update password.');
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)]">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/">
          <BrandSeal size="sm" />
        </Link>
      </div>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-7 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--brand-gold)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Security Step Required
          </div>
          <h1 className="mt-2 font-display text-2xl font-semibold text-[var(--text-primary)]">
            Set your permanent password
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Because you signed in with a temporary password, choose a new password (minimum 8
            characters) before entering your portal.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-md border border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] px-3.5 py-2.5 text-sm text-[var(--brand-crimson)]"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
              >
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-md bg-[var(--brand-blue)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 dark:text-[#0d131c]"
            >
              {submitting ? 'Updating…' : 'Save & Continue'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
