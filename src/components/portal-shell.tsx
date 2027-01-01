'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronDown,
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
  { shortLabel: string; label: string; badge: string; avatarBg: string }
> = {
  ADMIN: {
    shortLabel: 'Admin',
    label: 'Admin Console',
    badge: 'bg-[var(--role-admin-soft)] text-[var(--role-admin)]',
    avatarBg: 'bg-[var(--role-admin-soft)] text-[var(--role-admin)]',
  },
  STAFF: {
    shortLabel: 'Staff',
    label: 'Staff Portal',
    badge: 'bg-[var(--role-staff-soft)] text-[var(--role-staff)]',
    avatarBg: 'bg-[var(--role-staff-soft)] text-[var(--role-staff)]',
  },
  STUDENT: {
    shortLabel: 'Student',
    label: 'Student Portal',
    badge: 'bg-[var(--role-student-soft)] text-[var(--role-student)]',
    avatarBg: 'bg-[var(--role-student-soft)] text-[var(--role-student)]',
  },
  BUYER: {
    shortLabel: 'Library',
    label: 'Study Library',
    badge: 'bg-[var(--role-buyer-soft)] text-[var(--role-buyer)]',
    avatarBg: 'bg-[var(--role-buyer-soft)] text-[var(--role-buyer)]',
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
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const meta = ROLE_META[role];
  const initials = getInitials(fullName);

  useEffect(() => {
    setMobileNavOpen(false);
    setUserMenuOpen(false);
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

  useEffect(() => {
    if (!userMenuOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setUserMenuOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);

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

  function renderNavLinks(options?: { iconOnlyOnLg?: boolean; onItemClick?: () => void }) {
    const iconOnlyOnLg = options?.iconOnlyOnLg ?? false;
    return (
      <div className="space-y-4">
        {groupedNav.map((group) => (
          <div key={group.name ?? 'default'}>
            {group.name && (
              <p
                className={`mb-1 px-2.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-tertiary)] ${
                  iconOnlyOnLg ? 'lg:hidden xl:block' : ''
                }`}
              >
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
                      title={item.label}
                      className={`flex h-9 items-center rounded-[8px] px-2.5 text-[14px] text-[var(--text-tertiary)] opacity-60 ${
                        iconOnlyOnLg
                          ? 'justify-between lg:justify-center xl:justify-between'
                          : 'justify-between'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className={iconOnlyOnLg ? 'lg:hidden xl:inline' : ''}>
                          {item.label}
                        </span>
                      </span>
                      <span
                        className={`text-[11px] font-medium ${iconOnlyOnLg ? 'lg:hidden xl:inline' : ''}`}
                      >
                        Soon
                      </span>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={options?.onItemClick}
                    title={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] font-medium transition-colors duration-150 ${
                      iconOnlyOnLg ? 'lg:justify-center lg:px-0 xl:justify-start xl:px-2.5' : ''
                    } ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2 left-0 top-2 w-[2px] rounded-r-full bg-[var(--accent)]"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className={`truncate ${iconOnlyOnLg ? 'lg:hidden xl:inline' : ''}`}>
                      {item.label}
                    </span>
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
    <div className="min-h-dvh bg-[var(--bg-canvas)] lg:grid lg:grid-cols-[64px_1fr] xl:grid-cols-[232px_1fr]">
      {/* Desktop Flush Sidebar (64px icon rail at 1024px, 232px full at 1280px+) */}
      <aside className="hidden border-r border-[var(--border-rule)] bg-[var(--bg-sidebar)] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex h-14 shrink-0 items-center border-b border-[var(--border-rule)] px-3 xl:px-4">
          <Link href="/" className="min-w-0 lg:hidden xl:block">
            <BrandSeal size="sm" />
          </Link>
          <Link
            href="/"
            className="mx-auto hidden lg:block xl:hidden"
            aria-label="Skill Wings Academy Home"
          >
            <BrandSeal size="sm" showWordmark={false} />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-4 xl:px-3">
          <nav aria-label={`${meta.label} navigation`}>
            {renderNavLinks({ iconOnlyOnLg: true })}
          </nav>
          {sidebarFooter && <div className="mt-5 lg:hidden xl:block">{sidebarFooter}</div>}
        </div>

        <div className="shrink-0 space-y-2 border-t border-[var(--border-rule)] p-2 xl:p-3">
          <div className="flex items-center gap-2.5 rounded-[8px] border border-[var(--border-rule)] bg-[var(--bg-surface)] px-2.5 py-2 lg:justify-center lg:px-0 xl:justify-start xl:px-2.5">
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${meta.avatarBg}`}
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1 leading-tight lg:hidden xl:block">
              <p className="truncate font-mono-num text-[12px] font-medium text-[var(--text-primary)]">
                @{username}
              </p>
              <p className="truncate text-[11px] text-[var(--text-tertiary)]">{meta.shortLabel}</p>
            </div>
          </div>
          <Link
            href="/"
            title="Public Academy Site"
            className="flex h-8 items-center justify-between rounded-[8px] px-2 text-[12px] font-medium text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:justify-center xl:justify-between"
          >
            <span className="lg:hidden xl:inline">Public Site</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-col">
        {/* 56px Flush Top Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-rule)] bg-[var(--bg-topbar)]">
          <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open portal navigation"
                aria-expanded={mobileNavOpen}
                className="portal-btn h-9 w-9 p-0 border border-[var(--border-rule)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-hover)] lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link href="/" className="shrink-0 lg:hidden" aria-label="Skill Wings Academy Home">
                <BrandSeal size="sm" showWordmark={false} />
              </Link>

              <div className="flex min-w-0 items-center gap-2 text-[13px]">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 whitespace-nowrap ${meta.badge}`}
                >
                  {meta.shortLabel}
                </span>
                <span className="hidden text-[var(--text-tertiary)] sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="hidden truncate font-medium text-[var(--text-primary)] sm:inline">
                  {title}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {headerActions}
              <ThemeToggle />

              {/* Initials Avatar Menu */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-label="Account menu"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  className="portal-btn h-9 gap-1.5 rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] pl-1 pr-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ${meta.avatarBg}`}
                  >
                    {initials}
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-[var(--text-tertiary)]"
                    aria-hidden="true"
                  />
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-11 z-50 w-56 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1.5 shadow-[var(--shadow-modal)]"
                  >
                    <div className="border-b border-[var(--border-rule)] px-2.5 py-2">
                      <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                        {fullName}
                      </p>
                      <p className="truncate font-mono-num text-[12px] text-[var(--text-tertiary)]">
                        @{username} &middot; {meta.shortLabel}
                      </p>
                    </div>
                    <form action="/api/auth/logout" method="POST" className="pt-1">
                      <button
                        type="submit"
                        role="menuitem"
                        className="flex h-9 w-full items-center gap-2 rounded-[8px] px-2.5 text-[14px] font-medium text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger-soft)]"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign Out
                      </button>
                    </form>
                  </div>
                )}
              </div>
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
              className="fixed inset-0 bg-[#06090f]/65"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="animate-drawer-in relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--border-rule)] bg-[var(--bg-sidebar)] shadow-[var(--shadow-modal)]">
              <div className="flex h-14 items-center justify-between border-b border-[var(--border-rule)] px-4">
                <BrandSeal size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="portal-btn h-8 w-8 p-0 border border-[var(--border-rule)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                <nav aria-label={`${meta.label} mobile navigation`}>
                  {renderNavLinks({ onItemClick: () => setMobileNavOpen(false) })}
                </nav>
                {sidebarFooter && <div className="mt-4">{sidebarFooter}</div>}
              </div>
              <div className="border-t border-[var(--border-rule)] p-3 text-[12px] text-[var(--text-secondary)]">
                Signed in as <strong className="text-[var(--text-primary)]">{fullName}</strong> (
                <span className="font-mono-num">@{username}</span>)
              </div>
            </aside>
          </div>
        )}

        {/* Main Content (max 1280px, compact mobile gutters) */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-3.5 py-4 sm:p-6">
          <div className="mb-4 sm:mb-6">
            <h1 className="font-sans text-[22px] font-semibold leading-[28px] tracking-[-0.02em] text-[var(--text-primary)] sm:text-[28px] sm:leading-[34px]">
              {title}
            </h1>
            <p className="mt-1 max-w-3xl text-[13px] leading-[19px] text-[var(--text-secondary)] sm:text-[14px] sm:leading-5">
              {subtitle}
            </p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
