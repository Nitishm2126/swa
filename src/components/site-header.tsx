'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, Phone, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ACADEMY } from '@/lib/constants';
import { BrandSeal } from './brand-seal';
import { ThemeToggle } from './theme-toggle';

const NAV_LINKS = [
  { href: '/courses', label: 'Programs' },
  { href: '/materials', label: 'E-Materials' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40">
      {/* Slim Admissions Banner */}
      <div className="border-b border-white/10 bg-[var(--bg-navy)] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-[11px] sm:px-6">
          <p className="flex min-w-0 items-center gap-2 truncate font-medium text-white/90">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--brand-crimson)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
              2026–27
            </span>
            <span className="truncate">
              Admissions Open &middot; Separate Matric &amp; CBSE Batches &middot; Classes 7th to
              12th
            </span>
          </p>
          <a
            href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
            className="hidden shrink-0 items-center gap-1.5 font-mono-num text-[11px] font-medium text-white/90 transition-colors hover:text-white sm:inline-flex"
          >
            <Phone className="h-3 w-3 text-[#f3cf7a]" aria-hidden="true" />
            {ACADEMY.phoneDisplay}
          </a>
        </div>
      </div>

      {/* Main Frosted Navigation Bar */}
      <div className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)]/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
            <BrandSeal size="sm" />
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 rounded-full border border-[var(--border-rule)] bg-[var(--bg-subtle)]/70 p-1 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`btn-press rounded-full px-4 py-1.5 text-[13px] font-semibold whitespace-nowrap ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/login"
              className="btn-press hidden h-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold whitespace-nowrap text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] sm:inline-flex"
            >
              Portal Sign In
            </Link>
            <Link
              href="/contact"
              className="btn-press hidden h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-crimson)] px-4 text-xs font-bold whitespace-nowrap text-white shadow-xs hover:bg-[var(--brand-crimson-hover)] sm:inline-flex"
            >
              Enquire Now
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-4 shadow-xl lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 items-center rounded-lg px-3.5 text-sm font-semibold ${
                    active
                      ? 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[var(--border-rule)] pt-3">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="flex h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)]"
              >
                Portal Sign In
              </Link>
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="flex h-11 items-center justify-center rounded-lg bg-[var(--brand-crimson)] text-sm font-bold text-white"
              >
                Enquire Now
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
