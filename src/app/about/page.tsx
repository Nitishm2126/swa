import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'About',
};

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#061124] text-white">
        <img
          src="/images/study-desk.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#050e1d]/96 via-[#081730]/86 to-[#091a36]/55"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#f6d586]">
            About the Academy
          </span>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold text-white sm:text-5xl">
            Focused coaching built on consistency, not shortcuts.
          </h1>
        </div>
      </section>

      <div className="bg-dot-grid mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <div className="surface-card space-y-5 rounded-2xl p-7 text-base leading-relaxed text-[var(--text-secondary)] sm:p-9">
            <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
              Why Skill Wings Academy was founded
            </h2>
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

            <div className="grid gap-3 border-t border-[var(--border-rule)] pt-5 text-sm sm:grid-cols-2">
              {[
                'Separate Matric & CBSE cohorts',
                'Daily QR faculty check-in & live rosters',
                'Server-timed MCQ practice & analytics',
                'Sequential non-GST receipts & audit logs',
              ].map((pt) => (
                <div
                  key={pt}
                  className="flex items-center gap-2 font-medium text-[var(--text-primary)]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-ok)]" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link
                href="/contact"
                className="btn-press inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-6 text-sm font-bold text-white hover:bg-[var(--brand-crimson-hover)]"
              >
                Speak with us
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="surface-card flex flex-col items-center justify-center rounded-2xl p-7 text-center">
              <BrandSeal size="lg" showWordmark={false} />
              <p className="mt-5 font-display text-lg font-extrabold text-[var(--text-primary)]">
                Three Pillars
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {['Discipline', 'Passion', 'Hard Work'].map((pillar) => (
                  <span
                    key={pillar}
                    className="rounded-md border border-[var(--brand-gold)]/25 bg-[var(--brand-gold-soft)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--brand-gold)]"
                  >
                    {pillar}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs text-[var(--text-secondary)]">
                {ACADEMY.addressLine1}, {ACADEMY.addressLine2}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </PublicShell>
  );
}
