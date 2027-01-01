'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Phone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
  const [scrolled, setScrolled] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40">
      {/* Compact Brand Navy Announcement Bar */}
      <div className="bg-[var(--swa-navy)] text-white">
        <div className="swa-container flex items-center justify-between gap-3 py-1.5 text-xs">
          <p className="truncate font-medium text-white/95">
            <span className="mr-2 font-semibold text-[var(--swa-saffron)]">2026–27</span>
            Admissions Open &middot; Matric &amp; CBSE &middot; Classes 7th to 12th
          </p>
          <a
            href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
            className="hidden shrink-0 items-center gap-1.5 font-mono-num text-xs font-medium text-white/90 transition-colors hover:text-white sm:inline-flex"
          >
            <Phone className="h-3.5 w-3.5 text-[var(--swa-saffron)]" aria-hidden="true" />
            {ACADEMY.phoneDisplay}
          </a>
        </div>
      </div>

      {/* Main Sticky Navbar — solid crisp background with subtle shadow on scroll */}
      <div
        className={`border-b bg-[var(--bg-surface)] transition-[box-shadow,border-color] duration-200 ${
          scrolled
            ? 'border-[var(--border-strong)] shadow-[var(--shadow-header)]'
            : 'border-[var(--border-rule)]'
        }`}
      >
        <div className="swa-container flex h-16 items-center justify-between gap-4">
          <Link href="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
            <BrandSeal size="sm" />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`nav-underline inline-flex h-11 items-center px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'font-semibold text-[var(--brand-blue)]'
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
              className="btn-press hidden h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold whitespace-nowrap text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] sm:inline-flex"
            >
              Sign In
            </Link>
            <Link
              href="/contact"
              className="btn-press hidden h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-4 text-sm font-semibold whitespace-nowrap text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)] sm:inline-flex"
            >
              Enquire Now
            </Link>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="btn-press inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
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

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#0b1f3a]/45"
            onClick={() => {
              setMenuOpen(false);
              menuBtnRef.current?.focus();
            }}
          />
          <nav
            aria-label="Mobile navigation"
            className="animate-drawer-in relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--border-rule)] bg-[var(--bg-surface)] shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-rule)] px-4">
              <BrandSeal size="sm" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  menuBtnRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-rule)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-1 p-4">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-11 items-center rounded-lg px-3.5 text-sm font-medium ${
                      active
                        ? 'bg-[var(--brand-blue-soft)] font-semibold text-[var(--brand-blue)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-4 space-y-2.5 border-t border-[var(--border-rule)] pt-4">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)]"
                >
                  Sign In
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] text-sm font-semibold text-[var(--accent-btn-fg)]"
                >
                  Enquire Now
                </Link>
              </div>
            </div>

            <div className="border-t border-[var(--border-rule)] p-4 text-xs text-[var(--text-secondary)]">
              <a
                href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 font-mono-num font-semibold text-[var(--text-primary)]"
              >
                <Phone className="h-3.5 w-3.5 text-[var(--brand-blue)]" aria-hidden="true" />
                {ACADEMY.phoneDisplay}
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
