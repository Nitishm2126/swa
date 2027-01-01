import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy',
};

export default function RefundsPage() {
  return (
    <PublicShell>
      <div className="bg-[var(--bg-surface)] py-14">
        <article className="mx-auto max-w-[760px] space-y-7 px-4 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:px-6">
          <header className="border-b border-[var(--border-rule)] pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
              Legal Policy
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
              Refund &amp; Cancellation Policy
            </h1>
            <p className="mt-1.5 font-mono-num text-xs text-[var(--text-muted)]">
              Last updated: 28 Dec 2026
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              1. Digital Study Materials
            </h2>
            <p>
              Digital E-material purchases are{' '}
              <strong className="text-[var(--text-primary)]">
                non-refundable once account or viewing access is granted
              </strong>
              . Please confirm the class, board, subject, and access duration before completing
              payment.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              2. Eligible Exceptions
            </h2>
            <p>
              Refunds are approved solely in cases of verified{' '}
              <strong className="text-[var(--text-primary)]">duplicate payment</strong> or a{' '}
              <strong className="text-[var(--text-primary)]">
                technical error that prevents access from being activated
              </strong>
              . Approved refunds revoke the corresponding material entitlement and are recorded with
              a reference ID.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              3. How to Request Support
            </h2>
            <p>
              Contact {ACADEMY.name} on {ACADEMY.phoneDisplay} with your username, material name,
              payment date, and transaction screenshot/reference within 7 days of the payment issue.
            </p>
          </section>

          <nav
            aria-label="Other legal policies"
            className="flex flex-wrap gap-4 border-t border-[var(--border-rule)] pt-6 text-xs font-semibold text-[var(--brand-blue)]"
          >
            <Link href="/legal/terms" className="hover:underline">
              Terms &amp; Conditions
            </Link>
            <Link href="/legal/privacy" className="hover:underline">
              Privacy Policy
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
