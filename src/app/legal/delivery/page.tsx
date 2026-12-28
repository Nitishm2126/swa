import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Digital Delivery Policy',
};

export default function DeliveryPage() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl space-y-6 px-4 py-14 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-6">
        <header className="border-b border-[var(--border-rule)] pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
            Legal Policy
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)]">
            Digital Delivery Policy
          </h1>
          <p className="mt-1 font-mono-num text-xs text-[var(--text-muted)]">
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
            During our initial WhatsApp-assisted launch, access is typically activated after payment
            verification by administration. Once automated online checkout launches, verified
            payments unlock access automatically.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            3. Access Duration
          </h2>
          <p>
            Every granted E-material carries an explicit expiry date (displayed in your portal
            library). After expiry, viewing access locks automatically; extensions may be requested
            from administration.
          </p>
        </section>
      </article>
    </PublicShell>
  );
}
