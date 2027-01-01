import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
};

export default function TermsPage() {
  return (
    <PublicShell>
      <div className="bg-[var(--bg-surface)] py-14">
        <article className="mx-auto max-w-[760px] space-y-7 px-4 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:px-6">
          <header className="border-b border-[var(--border-rule)] pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
              Legal Policy
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
              Terms &amp; Conditions
            </h1>
            <p className="mt-1.5 font-mono-num text-xs text-[var(--text-muted)]">
              Last updated: 28 Dec 2026
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              1. Platform Accounts
            </h2>
            <p>
              Portal accounts for {ACADEMY.name} are provisioned individually by administration. You
              must keep your username and password confidential. Student and Buyer accounts allow
              one active device session at a time; signing in elsewhere signs out the previous
              device.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              2. Protected Study Materials &amp; Quizzes
            </h2>
            <p>
              All E-materials, notes, question banks, and quiz questions remain the intellectual
              property of {ACADEMY.name}. Materials are provided strictly for personal, view-only
              access during your assigned validity window. Recording, capturing, printing,
              redistributing, or sharing account access may lead to immediate revocation without
              refund.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              3. Fees &amp; Receipts
            </h2>
            <p>
              {ACADEMY.name} issues non-GST fee receipts for tuition payments recorded by the
              academy. Issued receipts carry unique financial-year numbers and cannot be edited;
              corrections are handled through formal void/reversal entries.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              4. Contact
            </h2>
            <p>
              Questions about these terms may be directed to {ACADEMY.name}, {ACADEMY.addressLine1},{' '}
              {ACADEMY.addressLine2}, or {ACADEMY.phoneDisplay}.
            </p>
          </section>

          <nav
            aria-label="Other legal policies"
            className="flex flex-wrap gap-4 border-t border-[var(--border-rule)] pt-6 text-xs font-semibold text-[var(--brand-blue)]"
          >
            <Link href="/legal/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            <Link href="/legal/refunds" className="hover:underline">
              Refund Policy
            </Link>
            <Link href="/legal/delivery" className="hover:underline">
              Digital Delivery Policy
            </Link>
          </nav>
        </article>
      </div>
    </PublicShell>
  );
}
