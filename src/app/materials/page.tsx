import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, LockKeyhole, MessageCircle, ShieldCheck } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { Reveal } from '@/components/reveal';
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
      <section className="relative overflow-hidden bg-[var(--swa-navy)] text-white">
        <img
          src="/images/books-stack.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0b1f3a]/95 to-[#0b1f3a]/80"
        />
        <div className="swa-container relative py-14 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--swa-saffron)]">
            E-Material Catalogue
          </p>
          <h1
            className="mt-2 font-display font-semibold text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)' }}
          >
            Notes, Question Banks &amp; Model Papers
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85">
            Every material opens inside a{' '}
            <strong className="text-white">protected, watermarked view-only reader</strong> for a
            fixed access window (raw PDF downloads disabled). Request via WhatsApp during launch.
          </p>
        </div>
      </section>

      <div className="swa-container py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-rule)] border-l-4 border-l-[var(--brand-blue)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-blue)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                {isLiveCatalog ? 'How access works' : 'Launch note'}
              </p>
              <p className="mt-0.5 text-xs sm:text-sm">
                {isLiveCatalog
                  ? 'All listed study materials are published by Skill Wings Academy and delivered inside our watermarked view-only reader.'
                  : 'Catalog items below are preview listings from Skill Wings Academy.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/legal/delivery" className="text-[var(--brand-blue)] hover:underline">
              Digital Delivery Policy
            </Link>
            <span className="text-[var(--text-muted)]">&middot;</span>
            <Link href="/legal/refunds" className="text-[var(--brand-blue)] hover:underline">
              Refund Policy
            </Link>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {materials.map((item, idx) => (
            <Reveal key={item.id} delayMs={Math.min(idx * 55, 165)}>
              <article className="surface-card flex h-full flex-col rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono-num font-medium">
                    {item.grade ? `${item.grade}th Std` : 'All Grades'} &middot; {item.board}{' '}
                    &middot; {item.subject}
                  </span>
                  <span className="font-semibold text-[var(--brand-blue)]">{item.category}</span>
                </div>

                <h2 className="mt-2.5 font-display text-xl font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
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
                    className="btn-press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--swa-whatsapp)] px-5 text-sm font-bold text-[#0b1f3a] hover:bg-[var(--swa-whatsapp-hover)]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    {item.isFree ? 'Request Free Access' : 'Buy on WhatsApp'}
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
