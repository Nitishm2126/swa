import Link from 'next/link';
import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import type { UserRole } from '@/lib/database.types';
import { BrandSeal } from './brand-seal';
import { ThemeToggle } from './theme-toggle';

export interface PortalNavItem {
  label: string;
  href: string;
  status: 'live' | 'next';
}

interface PortalShellProps {
  role: UserRole;
  fullName: string;
  username: string;
  title: string;
  subtitle: string;
  navItems: PortalNavItem[];
  children: ReactNode;
}

const ROLE_BADGE: Record<UserRole, { label: string; style: string }> = {
  ADMIN: {
    label: 'Admin Console',
    style: 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]',
  },
  STAFF: { label: 'Staff Portal', style: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]' },
  STUDENT: { label: 'Student Portal', style: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]' },
  BUYER: { label: 'Study Library', style: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]' },
};

export function PortalShell({
  role,
  fullName,
  username,
  title,
  subtitle,
  navItems,
  children,
}: PortalShellProps) {
  const badge = ROLE_BADGE[role];

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-rule)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="shrink-0">
              <BrandSeal size="sm" showWordmark={false} />
            </Link>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.style}`}
                >
                  {badge.label}
                </span>
              </div>
              <p className="mt-0.5 font-mono-num text-[11px] text-[var(--text-muted)]">
                @{username}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden text-sm font-medium text-[var(--text-secondary)] sm:inline">
              {fullName}
            </span>
            <ThemeToggle />
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[248px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav
            aria-label={`${badge.label} navigation`}
            className="surface-card space-y-0.5 rounded-xl p-2"
          >
            {navItems.map((item) => (
              <div
                key={item.href}
                className="flex min-h-10 items-center justify-between rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                {item.status === 'live' ? (
                  <Link href={item.href} className="block w-full font-semibold">
                    {item.label}
                  </Link>
                ) : (
                  <span>{item.label}</span>
                )}
                {item.status === 'next' && (
                  <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono-num text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                    Soon
                  </span>
                )}
              </div>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">
          <div className="border-b border-[var(--border-rule)] pb-5">
            <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
          </div>
          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
