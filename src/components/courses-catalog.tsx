'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, MessageCircle, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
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

  const hasFilters = boardFilter !== 'ALL' || gradeFilter !== 'ALL' || subjectFilter !== 'ALL';

  function resetAll() {
    setBoardFilter('ALL');
    setGradeFilter('ALL');
    setSubjectFilter('ALL');
  }

  return (
    <div>
      {/* Elevated Filter Bar */}
      <div className="surface-card mb-8 flex flex-col gap-4 rounded-2xl p-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-end">
          <div>
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Board Track
            </span>
            <div className="inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)]/60 p-1">
              {(['ALL', 'MATRIC', 'CBSE'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBoardFilter(b)}
                  className={`btn-press h-8 rounded-md px-3 text-xs font-bold ${
                    boardFilter === b
                      ? 'bg-[var(--brand-blue)] text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]"
            >
              Class / Standard
            </label>
            <select
              id="course-grade-filter"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="input-field h-10 min-w-[175px]"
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
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]"
            >
              Subject
            </label>
            <select
              id="course-subject-filter"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="input-field h-10 min-w-[175px]"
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

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-3 lg:border-0 lg:pt-0">
          <span className="font-mono-num text-xs font-medium text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text-primary)]">{filtered.length}</strong> of{' '}
            {offerings.length} programs
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="btn-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-soft)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No batches match those filters"
          description="Try resetting your board, grade, or subject filter — or message our Ambattur centre directly for custom batch enquiries."
          action={
            <button
              type="button"
              onClick={resetAll}
              className="btn-press inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white"
            >
              Show All Programs
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <article
              key={course.id}
              className="surface-card surface-card-interactive flex flex-col overflow-hidden rounded-2xl"
            >
              <div className="h-1 bg-[var(--brand-blue)]" />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="gold" mono>
                    {course.boards.join(' · ')}
                  </Badge>
                  <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-[var(--text-muted)]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {course.batchHint}
                  </span>
                </div>

                <h2 className="mt-4 font-display text-xl font-extrabold text-[var(--text-primary)]">
                  {course.gradeLabel}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {course.note}
                </p>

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

                <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-[var(--border-rule)] pt-4">
                  <Link
                    href="/contact"
                    className="btn-press inline-flex h-10 items-center justify-center rounded-lg border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Enquire
                  </Link>
                  <a
                    href={buildWhatsAppUrl(
                      `Hi, I'm interested in ${course.gradeLabel} (${course.boards.join(' / ')}) at Skill Wings Academy. Please share timings and fees.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-press inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-crimson)] px-3 text-xs font-bold text-white hover:bg-[var(--brand-crimson-hover)]"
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
