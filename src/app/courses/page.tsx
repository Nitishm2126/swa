import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CoursesCatalog } from '@/components/courses-catalog';
import { PublicShell } from '@/components/public-shell';
import { Reveal } from '@/components/reveal';
import { COURSE_OFFERINGS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Programs & Batches',
};

export default function CoursesPage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden bg-[var(--swa-navy)] text-white">
        <img
          src="/images/classroom.jpg"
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
            2026–27 Academic Programs
          </p>
          <h1
            className="mt-2 font-display font-semibold text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)' }}
          >
            Courses &amp; Batches
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85">
            Structured evening batches for 7th to 12th standard students in Ambattur. Matric and
            CBSE cohorts run separately to match school pacing and board exam patterns.
          </p>
        </div>
      </section>

      <div className="swa-container py-12">
        <CoursesCatalog offerings={COURSE_OFFERINGS} />

        <Reveal className="mt-12">
          <section className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <div className="grid gap-6 md:grid-cols-[1.2fr_auto] md:items-center">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  Separate Matric &amp; CBSE pacing
                </h2>
                <ul className="mt-3 grid gap-2 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
                    Weekly concept and past-paper tests
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
                    Daily attendance and progress logs
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
                    School marks verification
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
                    Protected digital revision notes
                  </li>
                </ul>
              </div>
              <Link
                href="/contact"
                className="btn-press inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-5 text-sm font-semibold text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
              >
                Enquire About Batches
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </Reveal>
      </div>
    </PublicShell>
  );
}
