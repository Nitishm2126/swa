import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CoursesCatalog } from '@/components/courses-catalog';
import { PublicShell } from '@/components/public-shell';
import { COURSE_OFFERINGS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Programs & Batches',
};

export default function CoursesPage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#061124] text-white">
        <img
          src="/images/classroom.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#050e1d]/96 via-[#081730]/86 to-[#091a36]/55"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#f6d586]">
            2026–27 Academic Curriculum
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
            Courses &amp; Batches
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85">
            Structured evening batches for 7th to 12th standard students in Ambattur. Matric and
            CBSE cohorts run separately to match school pacing and board exam patterns.
          </p>
        </div>
      </section>

      <div className="bg-dot-grid mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <CoursesCatalog offerings={COURSE_OFFERINGS} />

        {/* Track Comparison Strip */}
        <section className="surface-card mt-12 rounded-2xl p-6 sm:p-8">
          <div className="grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
                Not sure which batch fits?
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)]">
                Separate Matric &amp; CBSE pacing — zero mixed shortcuts
              </h2>
              <ul className="mt-3 grid gap-2 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
                  Weekly concept + past-paper tests
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
                  Daily attendance &amp; progress logs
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
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Link
                href="/contact"
                className="btn-press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-crimson-hover)]"
              >
                Schedule Counselling
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
