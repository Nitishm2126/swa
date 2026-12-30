'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { type CourseOffering, buildWhatsAppUrl } from '@/lib/constants';

interface CoursesCatalogProps {
  offerings: CourseOffering[];
}

export function CoursesCatalog({ offerings }: CoursesCatalogProps) {
  const [boardFilter, setBoardFilter] = useState<'ALL' | 'MATRIC' | 'CBSE'>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');

  const allSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const o of offerings) {
      for (const s of o.subjects) set.add(s);
    }
    return Array.from(set).sort();
  }, [offerings]);

  const filtered = useMemo(() => {
    return offerings.filter((course) => {
      if (boardFilter !== 'ALL' && !course.boards.includes(boardFilter)) return false;
      if (gradeFilter !== 'ALL' && !course.gradeRange.includes(Number(gradeFilter))) return false;
      if (subjectFilter !== 'ALL' && !course.subjects.includes(subjectFilter)) return false;
      return true;
    });
  }, [offerings, boardFilter, gradeFilter, subjectFilter]);

  return (
    <div>
      {/* Filter Bar */}
      <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
              Board
            </label>
            <div className="inline-flex rounded-lg border border-[var(--border-strong)] p-0.5">
              {(['ALL', 'MATRIC', 'CBSE'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBoardFilter(b)}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                    boardFilter === b
                      ? 'bg-[var(--brand-blue)] text-white dark:text-[#0d131c]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {b === 'ALL' ? 'All Boards' : b}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="course-grade-filter"
              className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]"
            >
              Standard
            </label>
            <select
              id="course-grade-filter"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold"
            >
              <option value="ALL">All Classes (7th–12th)</option>
              {[12, 11, 10, 9, 8, 7].map((g) => (
                <option key={g} value={String(g)}>
                  {g}th Standard
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="course-subject-filter"
              className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]"
            >
              Subject
            </label>
            <select
              id="course-subject-filter"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold"
            >
              <option value="ALL">All Subjects</option>
              {allSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-xs text-[var(--text-muted)]">
            Showing {filtered.length} of {offerings.length} programs
          </span>
          {(boardFilter !== 'ALL' || gradeFilter !== 'ALL' || subjectFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setBoardFilter('ALL');
                setGradeFilter('ALL');
                setSubjectFilter('ALL');
              }}
              className="text-xs font-bold text-[var(--brand-crimson)] hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
          No batches match that filter combination. Try resetting filters or message us on WhatsApp.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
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
      )}
    </div>
  );
}
