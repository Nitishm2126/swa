'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  FileSpreadsheet,
  FolderLock,
  GraduationCap,
  HelpCircle,
  IndianRupee,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareMore,
  QrCode,
  ScrollText,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { UserRole } from '@/lib/database.types';
import { BrandSeal } from './brand-seal';
import { ThemeToggle } from './theme-toggle';

export interface PortalNavItem {
  label: string;
  href: string;
  status: 'live' | 'next';
  group?: string;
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

const ROLE_BADGE: Record<UserRole, { label: string; style: string; avatarBg: string }> = {
  ADMIN: {
    label: 'Admin Console',
    style:
      'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)] border border-[var(--brand-crimson)]/25',
    avatarBg: 'bg-[var(--brand-crimson)] text-white',
  },
  STAFF: {
    label: 'Staff Portal',
    style:
      'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] border border-[var(--brand-blue)]/25',
    avatarBg: 'bg-[var(--brand-blue)] text-white',
  },
  STUDENT: {
    label: 'Student Portal',
    style: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)] border border-[var(--status-ok)]/25',
    avatarBg: 'bg-[var(--status-ok)] text-white',
  },
  BUYER: {
    label: 'Study Library',
    style:
      'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border border-[var(--brand-gold)]/25',
    avatarBg: 'bg-[var(--brand-gold)] text-white',
  },
};

function getNavIcon(href: string) {
  if (href === '/admin' || href === '/staff' || href === '/student') return LayoutDashboard;
  if (href.includes('/batches')) return Layers;
  if (href.includes('/sessions') || href.includes('/timetable')) return CalendarDays;
  if (href.includes('/academics')) return GraduationCap;
  if (href.includes('/progress')) return TrendingUp;
  if (href.includes('/students')) return Users;
  if (href.includes('/staff-qr') || href.includes('/check-in')) return QrCode;
  if (href.includes('/staff')) return UserCheck;
  if (href.includes('/materials') || href.includes('/library')) return FolderLock;
  if (href.includes('/fees')) return IndianRupee;
  if (href.includes('/announcements')) return Megaphone;
  if (href.includes('/enquiries')) return MessageSquareMore;
  if (href.includes('/audit-logs')) return ScrollText;
  if (href.includes('/settings')) return Settings;
  if (href.includes('/attendance')) return CheckSquare;
  if (href.includes('/marks') && !href.includes('/school-marks')) return FileSpreadsheet;
  if (href.includes('/school-marks')) return ClipboardCheck;
  if (href.includes('/verify')) return ShieldCheck;
  if (href.includes('/quizzes')) return HelpCircle;
  if (href.includes('/results')) return BarChart3;
  return BookOpen;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SW';
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? 'SW').toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

export function PortalShell({
  role,
  fullName,
  username,
  title,
  subtitle,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const badge = ROLE_BADGE[role];
  const initials = getInitials(fullName);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileNavOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileNavOpen]);

  function isActive(href: string) {
    if (href === '/admin' || href === '/staff' || href === '/student' || href === '/library') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderNavLinks(onItemClick?: () => void) {
    return (
      <div className="space-y-0.5">
        {navItems.map((item) => {
          const Icon = getNavIcon(item.href);
          const active = isActive(item.href);
          if (item.status === 'next') {
            return (
              <div
                key={item.href}
                className="flex min-h-10 items-center justify-between rounded-lg px-3 py-2 text-sm text-[var(--text-muted)] opacity-75"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono-num text-[10px] uppercase tracking-wide">
                  Soon
                </span>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onItemClick}
              aria-current={active ? 'page' : undefined}
              className={`btn-press flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold ${
                active
                  ? 'bg-[var(--brand-blue)] text-white shadow-xs dark:text-[#080e18]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-white dark:text-[#080e18]' : 'text-[var(--text-muted)]'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)]">
      {/* Top Portal Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-rule)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open portal navigation"
              aria-expanded={mobileNavOpen}
              className="btn-press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link href="/" className="shrink-0">
              <BrandSeal size="sm" showWordmark={false} />
            </Link>

            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.style}`}
                >
                  {badge.label}
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono-num text-[11px] text-[var(--text-muted)]">
                @{username}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-2.5 rounded-full border border-[var(--border-rule)] bg-[var(--bg-subtle)]/70 py-1 pl-1.5 pr-3 sm:flex">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-display text-[11px] font-bold ${badge.avatarBg}`}
              >
                {initials}
              </span>
              <span className="max-w-[160px] truncate text-xs font-semibold text-[var(--text-primary)]">
                {fullName}
              </span>
            </div>

            <ThemeToggle />

            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="btn-press inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <LogOut className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`${badge.label} menu`}
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="animate-drawer-in relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--border-rule)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-rule)] px-4 py-3.5">
              <BrandSeal size="sm" />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-rule)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <nav aria-label={`${badge.label} mobile navigation`}>
                {renderNavLinks(() => setMobileNavOpen(false))}
              </nav>
            </div>
            <div className="border-t border-[var(--border-rule)] p-3 text-xs text-[var(--text-muted)]">
              Signed in as <strong className="text-[var(--text-primary)]">{fullName}</strong> (@
              {username})
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[248px_1fr] lg:py-8">
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <nav aria-label={`${badge.label} navigation`} className="surface-card rounded-2xl p-2.5">
            {renderNavLinks()}
          </nav>
        </aside>

        <main className="min-w-0">
          <div className="border-b border-[var(--border-rule)] pb-5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-secondary)]">{subtitle}</p>
          </div>
          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
