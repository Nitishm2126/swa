'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, Loader2, MessageCircle } from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { ThemeToggle } from '@/components/theme-toggle';
import { AlertBanner } from '@/components/ui/alert-banner';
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
    <div className="grid min-h-dvh lg:grid-cols-[0.9fr_1.1fr]">
      {/* Left Restrained Academy Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[var(--swa-navy)] p-12 text-white lg:flex">
        <img
          src="/images/modern-library.jpg"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0b1f3a]/90 to-[#0b1f3a]/95"
        />

        <Link href="/" className="relative z-10 w-fit">
          <BrandSeal size="md" tone="inverse" />
        </Link>

        <div className="relative z-10 max-w-md space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--swa-saffron)]">
            Academy Portal
          </p>
          <h2 className="font-display text-3xl font-semibold leading-snug text-white">
            Sign in for students, staff, buyers, and administration.
          </h2>
          <p className="text-sm leading-relaxed text-white/75">
            Use the username and password issued by {ACADEMY.name}. You will be routed automatically
            to your assigned workspace.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/55">
          &copy; {new Date().getFullYear()} {ACADEMY.name}, Ambattur, Chennai.
        </p>
      </aside>

      {/* Right Focused Sign-In Column */}
      <div className="flex flex-col bg-[var(--bg-canvas)]">
        <div className="flex items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="lg:hidden">
              <BrandSeal size="sm" />
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to website
            </Link>
          </div>
          <ThemeToggle />
        </div>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="surface-card w-full max-w-md rounded-2xl p-7 sm:p-9">
            <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
              Sign In
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Enter your academy-issued username and password.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              {error && <AlertBanner tone="error">{error}</AlertBanner>}

              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Username <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., praveen.10a"
                  className="input-field h-12"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Password <span className="text-[var(--status-danger)]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field h-12 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="btn-press absolute top-0 right-0 inline-flex h-12 w-12 items-center justify-center rounded-r-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
                className="btn-press inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-4 text-sm font-semibold text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? 'Signing In…' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 space-y-2 border-t border-[var(--border-rule)] pt-5 text-xs text-[var(--text-secondary)]">
              <p>Accounts are provisioned only by administration (no public self-signup).</p>
              <a
                href={resetWa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Forgot password? Request a one-time reset from admin
              </a>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
