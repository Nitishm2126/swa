import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { PublicShell } from '@/components/public-shell';
import { Reveal } from '@/components/reveal';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'About',
};

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden bg-[var(--swa-navy)] text-white">
        <img
          src="/images/study-desk.jpg"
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
            About the Academy
          </p>
          <h1
            className="mt-2 max-w-3xl font-display font-semibold text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)' }}
          >
            Focused coaching built on consistency, not shortcuts.
          </h1>
        </div>
      </section>

      <div className="swa-container py-14">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          <Reveal>
            <div className="space-y-5 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base">
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
                Our approach at {ACADEMY.name}
              </h2>
              <p>
                Founded by <strong className="text-[var(--text-primary)]">{ACADEMY.founder}</strong>{' '}
                in Ambattur, Chennai, {ACADEMY.name} mentors students from 7th to 12th standard
                across Matric (Tamil Nadu State Board) and CBSE tracks.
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

              <div className="pt-3">
                <Link
                  href="/contact"
                  className="btn-press inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-6 text-sm font-semibold text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
                >
                  Speak with us
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <aside className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-7">
              <div className="flex flex-col items-center border-b border-[var(--border-rule)] pb-6 text-center">
                <BrandSeal size="lg" showWordmark={false} />
                <p className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                  Three Pillars
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {ACADEMY.addressLine1}, {ACADEMY.addressLine2}
                </p>
              </div>
              <ul className="mt-5 divide-y divide-[var(--border-rule)] text-center text-sm font-semibold tracking-wide text-[var(--text-primary)]">
                <li className="py-3">Discipline</li>
                <li className="py-3">Passion</li>
                <li className="py-3">Hard Work</li>
              </ul>
            </aside>
          </Reveal>
        </div>

        <Reveal variant="image" className="mt-14">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-rule)]">
            <img
              src="/images/classroom.jpg"
              alt="Classroom environment prepared for focused small-batch coaching"
              loading="lazy"
              className="aspect-[21/9] w-full object-cover"
            />
          </div>
        </Reveal>
      </div>
    </PublicShell>
  );
}
