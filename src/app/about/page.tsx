import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'About',
};

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-crimson)]">
            About the Academy
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-5xl">
            Focused coaching built on consistency, not shortcuts.
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1fr_280px]">
          <div className="surface-card space-y-4 rounded-2xl p-7 text-base leading-relaxed text-[var(--text-secondary)]">
            <p>
              Founded by <strong className="text-[var(--text-primary)]">{ACADEMY.founder}</strong>{' '}
              in Ambattur, Chennai, {ACADEMY.name} mentors students from 7th to 12th standard across
              Matric (Tamil Nadu State Board) and CBSE tracks.
            </p>
            <p>
              Our batches are deliberately kept small so every student&apos;s weekly progress,
              doubts, and exam writing habits are seen directly by faculty. Regular tuition tests
              are tracked alongside teacher-verified school exam marks so parents and students see
              real progress across the academic year.
            </p>
            <p>
              Every operational policy — from single-device protected study notes to immutable
              non-GST sequential receipts — keeps records honest and transparent for families.
            </p>

            <div className="pt-4">
              <Link
                href="/contact"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-6 text-sm font-bold text-white transition-colors hover:bg-[var(--brand-crimson-hover)]"
              >
                Speak with us
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <aside className="surface-card flex flex-col items-center justify-center rounded-2xl p-7 text-center">
            <BrandSeal size="lg" showWordmark={false} />
            <p className="mt-5 font-display text-lg font-extrabold text-[var(--text-primary)]">
              Three Pillars
            </p>
            <ul className="mt-3 space-y-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
              <li>Discipline</li>
              <li>Passion</li>
              <li>Hard Work</li>
            </ul>
          </aside>
        </div>
      </div>
    </PublicShell>
  );
}
