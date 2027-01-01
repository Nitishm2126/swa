'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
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
  sidebarFooter?: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
}

const ROLE_META: Record<
  UserRole,
  { label: string; badge: string; avatarBg: string; accentDot: string }
> = {
  ADMIN: {
    label: 'Admin Console',
    badge:
      'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)] border border-[var(--brand-crimson)]/25',
    avatarBg: 'bg-[var(--brand-crimson)] text-white',
    accentDot: 'bg-[var(--brand-crimson)]',
  },
  STAFF: {
    label: 'Staff Portal',
    badge:
      'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] dark:text-[#93c5fd] border border-[var(--brand-blue)]/25',
    avatarBg: 'bg-[var(--brand-blue)] text-white',
    accentDot: 'bg-[var(--brand-blue)]',
  },
  STUDENT: {
    label: 'Student Portal',
    badge: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)] border border-[var(--status-ok)]/25',
    avatarBg: 'bg-[var(--status-ok)] text-white',
    accentDot: 'bg-[var(--status-ok)]',
  },
  BUYER: {
    label: 'Study Library',
    badge:
      'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border border-[var(--brand-gold)]/25',
    avatarBg: 'bg-[var(--brand-gold)] text-white',
    accentDot: 'bg-[var(--brand-gold)]',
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
  sidebarFooter,
  headerActions,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const meta = ROLE_META[role];
  const initials = getInitials(fullName);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileNavOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileNavOpen]);

  const groupedNav = useMemo(() => {
    const groups: Array<{ name: string | null; items: PortalNavItem[] }> = [];
    for (const item of navItems) {
      const gName = item.group ?? null;
      const last = groups[groups.length - 1];
      if (!last || last.name !== gName) {
        groups.push({ name: gName, items: [item] });
      } else {
        last.items.push(item);
      }
    }
    return groups;
  }, [navItems]);

  function isActive(href: string) {
    if (href === '/admin' || href === '/staff' || href === '/student' || href === '/library') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderNavLinks(onItemClick?: () => void) {
    return (
      <div className="space-y-2.5">
        {groupedNav.map((group) => (
          <div key={group.name ?? 'default'}>
            {group.name && (
              <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {group.name}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = getNavIcon(item.href);
                const active = isActive(item.href);

                if (item.status === 'next') {
                  return (
                    <div
                      key={item.href}
                      className="flex min-h-8 items-center justify-between rounded-lg px-3 py-1.5 text-sm text-[var(--text-muted)] opacity-70"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono-num text-[10px] uppercase">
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
                    className={`btn-press relative flex min-h-8 items-center gap-2.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold ${
                      active
                        ? 'border-[var(--nav-active-border)] bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] shadow-xs'
                        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-current opacity-85"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-current' : 'text-[var(--text-muted)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop Sticky Workspace Rail */}
      <aside className="hidden border-r border-[var(--border-rule)] bg-[var(--bg-surface)] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-rule)] px-4">
          <Link href="/" className="min-w-0">
            <BrandSeal size="sm" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <nav aria-label={`${meta.label} navigation`}>{renderNavLinks()}</nav>
          {sidebarFooter && <div className="mt-5">{sidebarFooter}</div>}
        </div>

        {/* User Profile & Public Switcher Footer */}
        <div className="shrink-0 space-y-2.5 border-t border-[var(--border-rule)] bg-[var(--bg-subtle)]/45 p-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-2">
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${meta.avatarBg}`}
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-bold text-[var(--text-primary)]">{fullName}</p>
              <p className="truncate font-mono-num text-[11px] text-[var(--text-muted)]">
                @{username}
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <span>Public Academy Site</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-col">
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-rule)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open portal navigation"
                aria-expanded={mobileNavOpen}
                className="btn-press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <Link href="/" className="shrink-0 lg:hidden">
                <BrandSeal size="sm" showWordmark={false} />
              </Link>

              <div className="flex min-w-0 items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${meta.badge}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${meta.accentDot}`}
                    aria-hidden="true"
                  />
                  {meta.label}
                </span>
                <ChevronRight
                  className="hidden h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] sm:block"
                  aria-hidden="true"
                />
                <span className="hidden truncate font-semibold text-[var(--text-primary)] sm:block">
                  {title}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {headerActions}
              <div className="hidden items-center gap-2 rounded-full border border-[var(--border-rule)] bg-[var(--bg-subtle)]/70 py-1 pl-1.5 pr-3 md:flex lg:hidden">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-display text-[10px] font-bold ${meta.avatarBg}`}
                >
                  {initials}
                </span>
                <span className="max-w-[140px] truncate text-xs font-semibold text-[var(--text-primary)]">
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
            aria-label={`${meta.label} menu`}
          >
            <div
              className="fixed inset-0 bg-[#050911]/60 backdrop-blur-xs"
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
                <nav aria-label={`${meta.label} mobile navigation`}>
                  {renderNavLinks(() => setMobileNavOpen(false))}
                </nav>
                {sidebarFooter && <div className="mt-4">{sidebarFooter}</div>}
              </div>
              <div className="border-t border-[var(--border-rule)] bg-[var(--bg-subtle)]/50 p-3 text-xs text-[var(--text-muted)]">
                Signed in as <strong className="text-[var(--text-primary)]">{fullName}</strong> (@
                {username})
              </div>
            </aside>
          </div>
        )}

        {/* Main Page Content */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="border-b border-[var(--border-rule)] pb-5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
              {title}
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {subtitle}
            </p>
          </div>
          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
