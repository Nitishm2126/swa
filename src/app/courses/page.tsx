import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { COURSE_OFFERINGS, buildWhatsAppUrl } from '@/lib/constants';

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
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {COURSE_OFFERINGS.map((course) => (
            <article
              key={course.id}
              className="surface-card surface-card-interactive flex flex-col overflow-hidden rounded-2xl"
            >
              <div className="h-1.5 bg-[var(--brand-blue)]" />
              <div className="flex flex-1 flex-col p-6">
                <span className="inline-block w-fit rounded-md bg-[var(--brand-gold-soft)] px-2.5 py-1 font-mono-num text-[11px] font-bold text-[var(--brand-gold)]">
                  {course.batchHint}
                </span>
                <h2 className="mt-4 font-display text-xl font-extrabold text-[var(--text-primary)]">
                  {course.gradeLabel}
                </h2>
                <p className="mt-2 flex-1 text-sm text-[var(--text-secondary)]">{course.note}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {course.subjects.map((subject) => (
                    <span
                      key={subject}
                      className="rounded-md border border-[var(--border-rule)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      {subject}
                    </span>
                  ))}
                </div>
                <div className="mt-6 flex gap-2 border-t border-[var(--border-rule)] pt-4">
                  <Link
                    href="/contact"
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Enquire
                  </Link>
                  <a
                    href={buildWhatsAppUrl(
                      `Hi, I'm interested in ${course.gradeLabel} (${course.boards.join(' / ')}) at Skill Wings Academy. Please share timings and fees.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-crimson)] px-3 text-xs font-bold text-white transition-colors hover:bg-[var(--brand-crimson-hover)]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
