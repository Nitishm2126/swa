import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, LockKeyhole, MessageCircle } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { buildWhatsAppUrl, formatINRFromPaise } from '@/lib/constants';
import { getPublicMaterials } from '@/lib/db/public-materials';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Study Materials',
};

export default async function MaterialsPage() {
  const { items: materials, isLiveCatalog } = await getPublicMaterials();

  return (
    <PublicShell>
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#081529] text-white">
        <img
          src="/images/books-stack.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#071324]/92 via-[#0b1f3b]/82 to-[#0b1f3b]/55"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#f6d586]">
            E-Material Catalogue
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-5xl">
            Notes, Question Banks &amp; Model Papers
          </h1>
          <p className="mt-3 max-w-2xl text-base text-white/85">
            Every material opens inside a{' '}
            <strong className="text-white">protected, watermarked view-only reader</strong> for a
            fixed access window (no raw PDF downloads). Tap WhatsApp to purchase during launch.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[var(--brand-gold)]/35 bg-[var(--brand-gold-soft)] px-4 py-3 text-xs text-[var(--text-primary)]">
          <strong>{isLiveCatalog ? 'How access works:' : 'Launch note:'}</strong>{' '}
          {isLiveCatalog
            ? 'All listed study materials are published by Skill Wings Academy and delivered inside our watermarked view-only reader.'
            : 'Catalog items below are preview listings from Skill Wings Academy.'}{' '}
          Review our{' '}
          <Link href="/legal/delivery" className="font-semibold underline">
            Digital Delivery Policy
          </Link>{' '}
          and{' '}
          <Link href="/legal/refunds" className="font-semibold underline">
            Refund Policy
          </Link>{' '}
          before purchasing.
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {materials.map((item) => (
            <article
              key={item.id}
              className="surface-card surface-card-interactive flex flex-col rounded-2xl p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span className="font-mono-num font-semibold uppercase tracking-wide">
                  {item.grade ? `${item.grade}th Std` : 'All Grades'} &middot; {item.board} &middot;{' '}
                  {item.subject}
                </span>
                <span className="rounded-md bg-[var(--brand-blue-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-blue)]">
                  {item.category}
                </span>
              </div>

              <h2 className="mt-3 font-display text-xl font-extrabold text-[var(--text-primary)]">
                {item.title}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                {item.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1 font-medium text-[var(--brand-gold)]">
                  <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                  View-only, watermarked
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.defaultAccessDays}-day access
                </span>
                {item.pageCount && <span className="font-mono-num">{item.pageCount} pages</span>}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
                <span className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
                  {formatINRFromPaise(item.pricePaise)}
                </span>
                <a
                  href={buildWhatsAppUrl(
                    `Hi, I'm interested in "${item.title}" (${item.board}, ${formatINRFromPaise(item.pricePaise)}). Please share payment instructions.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-5 text-sm font-bold text-white transition-colors hover:bg-[var(--brand-crimson-hover)]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {item.isFree ? 'Request Free Access' : 'Buy on WhatsApp'}
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
