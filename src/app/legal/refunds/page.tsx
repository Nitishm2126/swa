import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy',
};

export default function RefundsPage() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl space-y-6 px-4 py-14 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-6">
        <header className="border-b border-[var(--border-rule)] pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
            Legal Policy
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)]">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-1 font-mono-num text-xs text-[var(--text-muted)]">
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
            . Approved refunds revoke the corresponding material entitlement and are recorded with a
            reference ID.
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
      </article>
    </PublicShell>
  );
}
