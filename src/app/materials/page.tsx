import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, LockKeyhole, MessageCircle, ShieldCheck } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { Badge } from '@/components/ui/badge';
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
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#061124] text-white">
        <img
          src="/images/books-stack.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#050e1d]/94 via-[#081730]/84 to-[#091a36]/55"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#f6d586]">
            E-Material Catalogue
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
            Notes, Question Banks &amp; Model Papers
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85">
            Every material opens inside a{' '}
            <strong className="text-white">protected, watermarked view-only reader</strong> for a
            fixed access window (raw PDF downloads disabled). Request via WhatsApp during launch.
          </p>
        </div>
      </section>

      <div className="bg-dot-grid mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border-l-4 border-l-[var(--brand-gold)] p-5 text-xs text-[var(--text-secondary)]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-gold)]" />
            <div>
              <p className="font-bold text-[var(--text-primary)]">
                {isLiveCatalog ? 'Live Academy Digital Store' : 'Digital Store Preview'}
              </p>
              <p className="mt-0.5">
                {isLiveCatalog
                  ? 'Published directly by Skill Wings Academy and delivered inside our watermarked view-only reader.'
                  : 'Items below reflect upcoming Skill Wings Academy study material packs.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link
              href="/legal/delivery"
              className="text-[var(--brand-blue)] hover:underline dark:text-[#93c5fd]"
            >
              Digital Delivery Policy
            </Link>
            <span className="text-[var(--text-muted)]">&middot;</span>
            <Link
              href="/legal/refunds"
              className="text-[var(--brand-blue)] hover:underline dark:text-[#93c5fd]"
            >
              Refund Policy
            </Link>
          </div>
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
                <Badge tone="blue">{item.category}</Badge>
              </div>

              <h2 className="mt-3 font-display text-xl font-extrabold text-[var(--text-primary)]">
                {item.title}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                {item.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--brand-gold)]">
                  <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                  View-only, watermarked
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-num">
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
                  className="btn-press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-crimson-hover)]"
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
