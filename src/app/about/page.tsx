import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandSeal } from '@/components/brand-seal';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'About',
};

export default function AboutPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
          About the Academy
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
          Focused coaching built on consistency, not shortcuts.
        </h1>

        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_240px]">
          <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
            <p>
              Founded by <strong className="text-[var(--text-primary)]">{ACADEMY.founder}</strong>{' '}
              in Ambattur, Chennai, {ACADEMY.name} mentors students from 7th to 12th standard across
              Matric (Tamil Nadu State Board) and CBSE tracks.
            </p>
            <p>
              Our batches are deliberately kept small so every student&apos;s weekly progress,
              doubts, and exam writing habits are seen directly by teachers. Regular tuition tests
              are tracked alongside verified school examination marks so parents and students see
              real movement across the academic year.
            </p>
            <p>
              Every policy — from single-device protected study notes to clear non-GST receipts —
              keeps operations simple, honest, and transparent for families.
            </p>

            <div className="pt-4">
              <Link
                href="/contact"
                className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white hover:bg-[var(--brand-blue-hover)] dark:text-[#0d131c]"
              >
                Speak with us
              </Link>
            </div>
          </div>

          <aside className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 text-center">
            <BrandSeal size="lg" showWordmark={false} />
            <p className="mt-4 font-display text-base font-semibold text-[var(--text-primary)]">
              Three Pillars
            </p>
            <ul className="mt-2 space-y-1 text-xs font-medium uppercase tracking-[0.08em] text-[var(--brand-gold)]">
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
