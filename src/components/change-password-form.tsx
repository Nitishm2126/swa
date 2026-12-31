'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { ThemeToggle } from '@/components/theme-toggle';
import { AlertBanner } from '@/components/ui/alert-banner';
import { changePasswordSchema } from '@/lib/validation';

export function ChangePasswordForm({ username }: { username: string }) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
        <ThemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="surface-card w-full max-w-md rounded-2xl p-7 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-md bg-[var(--brand-gold-soft)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--brand-gold)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            First-Login Security Step
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Set your permanent password
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Signed in as <span className="font-mono-num font-semibold">@{username}</span> with a
            one-time temporary password. Choose a new password (minimum 8 characters) to unlock your
            portal.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {error && <AlertBanner tone="error">{error}</AlertBanner>}

            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field pr-11"
                  placeholder="Minimum 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showNew ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-field pr-11"
                  placeholder="Re-enter your new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={
                    showConfirm ? 'Hide confirmation password' : 'Show confirmation password'
                  }
                  className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-press mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[var(--brand-blue)] px-4 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 dark:text-[#080e18]"
            >
              {submitting ? 'Updating password…' : 'Save & Continue to Portal'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
