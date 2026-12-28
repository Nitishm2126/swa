import type { Metadata } from 'next';
import { MessageCircle } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { COURSE_OFFERINGS, buildWhatsAppUrl } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Courses & Batches',
};

export default function CoursesPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
          Curriculum
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
          Courses &amp; Programs
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[var(--text-secondary)]">
          Structured classroom batches for 7th to 12th standard students in Ambattur. Matric and
          CBSE batches run separately to match school pacing and board exam patterns.
        </p>

        <div className="mt-10 space-y-4">
          {COURSE_OFFERINGS.map((course) => (
            <article
              key={course.id}
              className="grid gap-6 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 md:grid-cols-[200px_1fr_auto] md:items-center"
            >
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {course.gradeLabel}
                </h2>
                <p className="mt-1 font-mono-num text-xs font-medium text-[var(--brand-gold)]">
                  {course.batchHint}
                </p>
              </div>
              <div>
                <p className="text-sm text-[var(--text-secondary)]">{course.note}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {course.subjects.map((subject) => (
                    <span
                      key={subject}
                      className="rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                    >
                      {subject}
                    </span>
                  ))}
                </div>
              </div>
              <a
                href={buildWhatsAppUrl(
                  `Hi, I'm interested in ${course.gradeLabel} (${course.boards.join(' / ')}) at Skill Wings Academy. Please share timings and fees.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-[var(--brand-blue)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] dark:text-[#0d131c]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Enquire on WhatsApp
              </a>
            </article>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
