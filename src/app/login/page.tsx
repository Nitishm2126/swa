'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Eye, EyeOff, KeyRound, MessageCircle } from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { ThemeToggle } from '@/components/theme-toggle';
import { ACADEMY, buildWhatsAppUrl } from '@/lib/constants';
import { loginSchema } from '@/lib/validation';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json()) as { ok?: boolean; redirectTo?: string; error?: string };
      if (!res.ok || !data.redirectTo) {
        setError(data.error || 'Invalid username or password.');
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const resetWa = buildWhatsAppUrl(
    'Hi, I forgot my Skill Wings Academy portal password. Please help reset it.',
  );

  return (
    <div className="grid min-h-dvh lg:grid-cols-[0.95fr_1.05fr]">
      {/* Left Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#081529] p-12 text-white lg:flex">
        <img
          src="/images/modern-library.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#071324]/90 via-[#0b1f3b]/80 to-[#071324]/95"
        />

        <Link href="/" className="relative z-10">
          <BrandSeal size="md" tone="inverse" />
        </Link>

        <div className="relative z-10 max-w-md space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#f3cf7a]">
            Unified Academy Portal
          </p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">
            One login for Admin, Staff, Students &amp; E-Materials.
          </h2>
          <ul className="space-y-2.5 text-sm text-white/85">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#7fe3af]" aria-hidden="true" />
              Secure, private academy accounts for every family
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#7fe3af]" aria-hidden="true" />
              Single-device session protection for learners
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#7fe3af]" aria-hidden="true" />
              Daily QR check-in, marks, quizzes &amp; receipts
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/60">
          &copy; {new Date().getFullYear()} {ACADEMY.name}, Ambattur, Chennai.
        </p>
      </aside>

      {/* Right Sign-In Form */}
      <div className="flex flex-col bg-[var(--bg-canvas)]">
        <div className="flex items-center justify-between px-4 py-4 sm:px-8">
          <Link href="/" className="lg:invisible">
            <BrandSeal size="sm" />
          </Link>
          <ThemeToggle />
        </div>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="surface-card w-full max-w-md rounded-2xl p-7 sm:p-9">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-[var(--brand-crimson)]">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Portal Sign In
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Sign in with the username &amp; password issued by {ACADEMY.name}.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] px-3.5 py-2.5 text-sm text-[var(--brand-crimson)]"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-username"
                  className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., praveen.10a"
                  className="h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 font-mono-num text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-3.5 pr-12 text-sm text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0 top-0 inline-flex h-12 w-12 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? (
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
                className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-lg bg-[var(--brand-crimson)] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[var(--brand-crimson-hover)] disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 space-y-2 border-t border-[var(--border-rule)] pt-4 text-xs text-[var(--text-muted)]">
              <p>Accounts are issued only by administration (no public self-signup).</p>
              <a
                href={resetWa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-blue)] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Forgot password? Request a reset from admin
              </a>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
