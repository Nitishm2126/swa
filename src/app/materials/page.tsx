import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, LockKeyhole, MessageCircle } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { STARTER_MATERIALS, buildWhatsAppUrl, formatINRFromPaise } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Study Materials',
};

export default function MaterialsPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
          E-Material Catalogue
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
          Structured Notes, Question Banks &amp; Model Papers
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[var(--text-secondary)]">
          All study materials are delivered inside a{' '}
          <strong className="text-[var(--text-primary)]">
            protected, watermarked view-only reader
          </strong>{' '}
          (no raw PDF downloads) for a fixed access duration. To purchase during our initial launch,
          tap WhatsApp — after verification we activate your account right away.
        </p>

        <div className="mt-6 rounded-md border border-[var(--brand-gold)]/40 bg-[var(--brand-gold-soft)] px-4 py-3 text-xs text-[var(--text-primary)]">
          <strong>Launch note:</strong> Catalog items below are starter preview listings until live
          Cloudflare D1 records are populated. See our{' '}
          <Link href="/legal/delivery" className="underline">
            Digital Delivery Policy
          </Link>{' '}
          and{' '}
          <Link href="/legal/refunds" className="underline">
            Refund Policy
          </Link>{' '}
          before purchasing.
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {STARTER_MATERIALS.map((item) => (
            <article
              key={item.id}
              className="flex flex-col rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span className="font-mono-num uppercase tracking-wide">
                  {item.grade ? `${item.grade}th Std` : 'All Grades'} &middot; {item.board} &middot;{' '}
                  {item.subject}
                </span>
                <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  {item.category}
                </span>
              </div>

              <h2 className="mt-3 font-display text-xl font-semibold text-[var(--text-primary)]">
                {item.title}
              </h2>
              <p className="mt-2 flex-1 text-sm text-[var(--text-secondary)]">{item.description}</p>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <LockKeyhole
                    className="h-3.5 w-3.5 text-[var(--brand-gold)]"
                    aria-hidden="true"
                  />
                  View-only, watermarked
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.defaultAccessDays}-day access
                </span>
                {item.pageCount && <span className="font-mono-num">{item.pageCount} pages</span>}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
                <span className="font-mono-num text-lg font-semibold text-[var(--text-primary)]">
                  {formatINRFromPaise(item.pricePaise)}
                </span>
                <a
                  href={buildWhatsAppUrl(
                    `Hi, I'm interested in "${item.title}" (${item.board}, ${formatINRFromPaise(item.pricePaise)}). Please share payment instructions.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand-blue)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] dark:text-[#0d131c]"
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
