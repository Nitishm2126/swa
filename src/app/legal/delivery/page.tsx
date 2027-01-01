import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Digital Delivery Policy',
};

export default function DeliveryPage() {
  return (
    <PublicShell>
      <div className="bg-[var(--bg-surface)] py-14">
        <article className="mx-auto max-w-[760px] space-y-7 px-4 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:px-6">
          <header className="border-b border-[var(--border-rule)] pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
              Legal Policy
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
              Digital Delivery Policy
            </h1>
            <p className="mt-1.5 font-mono-num text-xs text-[var(--text-muted)]">
              Last updated: 28 Dec 2026
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              1. Format of Delivery
            </h2>
            <p>
              No physical shipping applies. E-materials are delivered digitally through the{' '}
              {ACADEMY.name} web portal inside a{' '}
              <strong className="text-[var(--text-primary)]">
                watermarked, view-only online reader
              </strong>
              . Raw PDF downloads are not provided.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              2. Activation Timeline
            </h2>
            <p>
              During our initial WhatsApp-assisted launch, access is typically activated after
              payment verification by administration. Once automated online checkout launches,
              verified payments unlock access automatically.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              3. Access Duration
            </h2>
            <p>
              Every granted E-material carries an explicit expiry date (displayed in your portal
              library). After expiry, viewing access locks automatically; extensions may be
              requested from administration.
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
            <Link href="/legal/refunds" className="hover:underline">
              Refund Policy
            </Link>
          </nav>
        </article>
      </div>
    </PublicShell>
  );
}
