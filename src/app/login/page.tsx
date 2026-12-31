'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  MessageCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { ThemeToggle } from '@/components/theme-toggle';
import { AlertBanner } from '@/components/ui/alert-banner';
import { FormField } from '@/components/ui/form-field';
import { ACADEMY, buildWhatsAppUrl } from '@/lib/constants';
import { loginSchema } from '@/lib/validation';

const PORTAL_ROLES = [
  { label: 'Admin', icon: ShieldCheck, hint: 'Operations, Fees & Audit' },
  { label: 'Staff', icon: UserCheck, hint: 'QR Check-In & Marks' },
  { label: 'Student', icon: GraduationCap, hint: 'Rosters, Quizzes & Results' },
  { label: 'Buyer', icon: BookOpen, hint: 'Protected Study Library' },
];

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
      {/* Left Studio Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#071326] p-12 text-white lg:flex">
        <img
          src="/images/modern-library.jpg"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#061022]/92 via-[#091a36]/84 to-[#060f1f]/96"
        />

        <Link href="/" className="relative z-10 w-fit">
          <BrandSeal size="md" tone="inverse" />
        </Link>

        <div className="relative z-10 max-w-md space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f3cf7a]">
              Unified Academy Portal
            </span>
            <h2 className="mt-3 font-display text-4xl font-extrabold leading-[1.1] tracking-tight">
              One sign-in for{' '}
              <span className="font-serif-accent font-semibold italic text-[#f6d586]">
                every role
              </span>{' '}
              at Skill Wings.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Sign in with your academy-issued username and password. Access routes automatically to
              your assigned workspace.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {PORTAL_ROLES.map(({ label, icon: Icon, hint }) => (
              <div
                key={label}
                className="rounded-xl border border-white/15 bg-white/8 px-3.5 py-3 backdrop-blur-xs"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Icon className="h-4 w-4 text-[#f3cf7a]" aria-hidden="true" />
                  {label}
                </div>
                <p className="mt-1 text-[11px] text-white/70">{hint}</p>
              </div>
            ))}
          </div>

          <ul className="space-y-2.5 border-t border-white/15 pt-5 text-sm text-white/85">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6ee7b7]" aria-hidden="true" />
              Single-device session protection for learners &amp; buyers
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6ee7b7]" aria-hidden="true" />
              Rotating QR staff check-in, marks, quizzes &amp; sequential receipts
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6ee7b7]" aria-hidden="true" />
              Mandatory first-login password change for temporary credentials
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/55">
          &copy; {new Date().getFullYear()} {ACADEMY.name}, Ambattur, Chennai.
        </p>
      </aside>

      {/* Right Sign-In Form */}
      <div className="bg-dot-grid flex flex-col bg-[var(--bg-canvas)]">
        <div className="flex items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="lg:hidden">
              <BrandSeal size="sm" />
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Website
            </Link>
          </div>
          <ThemeToggle />
        </div>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="surface-card animate-hero-reveal w-full max-w-md rounded-2xl p-6 sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-md border border-[var(--brand-crimson)]/25 bg-[var(--brand-crimson-soft)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--brand-crimson)]">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Portal Sign In
            </div>
            <h1 className="mt-3.5 font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Enter your academy username &amp; password to open your portal.
            </p>

            {/* Mobile role badges */}
            <div className="mt-4 flex flex-wrap gap-1.5 lg:hidden">
              {PORTAL_ROLES.map(({ label }) => (
                <span
                  key={label}
                  className="rounded-md border border-[var(--border-rule)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]"
                >
                  {label}
                </span>
              ))}
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {error && <AlertBanner tone="error">{error}</AlertBanner>}

              <FormField id="login-username" label="Username" required>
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
                  className="input-field h-12 font-mono-num"
                />
              </FormField>

              <FormField id="login-password" label="Password" required>
                <div className="relative">
                  <input
                    id="login-password"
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
                    className="btn-press absolute right-0 top-0 inline-flex h-12 w-12 items-center justify-center rounded-r-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </FormField>

              <button
                type="submit"
                disabled={submitting}
                className="btn-press mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-4 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-crimson-hover)] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? 'Signing In…' : 'Sign In to Portal'}
              </button>
            </form>

            <div className="mt-6 space-y-2.5 border-t border-[var(--border-rule)] pt-5 text-xs text-[var(--text-muted)]">
              <p>Accounts are provisioned only by administration (no public self-signup).</p>
              <a
                href={resetWa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-blue)] hover:underline dark:text-[#93c5fd]"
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
