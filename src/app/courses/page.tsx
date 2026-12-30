import type { Metadata } from 'next';
import { CoursesCatalog } from '@/components/courses-catalog';
import { PublicShell } from '@/components/public-shell';
import { COURSE_OFFERINGS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Programs & Batches',
};

export default function CoursesPage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#081529] text-white">
        <img
          src="/images/classroom.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#071324]/95 via-[#0b1f3b]/85 to-[#0b1f3b]/55"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#f6d586]">Curriculum</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-5xl">
            Courses &amp; Batches
          </h1>
          <p className="mt-3 max-w-2xl text-base text-white/85">
            Structured evening batches for 7th to 12th standard students in Ambattur. Matric and
            CBSE cohorts run separately to match school pacing and board exam patterns.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <CoursesCatalog offerings={COURSE_OFFERINGS} />
      </div>
    </PublicShell>
  );
}
