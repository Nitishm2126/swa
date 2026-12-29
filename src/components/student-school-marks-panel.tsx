'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface SubjectOption {
  id: string;
  name: string;
}

interface SchoolMarkRow {
  id: string;
  max_marks: number;
  obtained_marks: number | null;
  verification_status: string;
  created_at: string;
  examinations: {
    title: string;
    exam_date: string;
    subjects: { name: string } | null;
  } | null;
}

const STATUS_STYLE: Record<string, string> = {
  APPROVED: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
  PENDING: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]',
  REJECTED: 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]',
  CORRECTION_REQUESTED: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]',
};

export function StudentSchoolMarksPanel() {
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [marks, setMarks] = useState<SchoolMarkRow[]>([]);

  const [examName, setExamName] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [maxMarks, setMaxMarks] = useState(100);
  const [obtainedMarks, setObtainedMarks] = useState('');

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const res = await fetch('/api/student/school-marks');
    const data = (await res.json()) as {
      ok?: boolean;
      marks?: SchoolMarkRow[];
      subjects?: SubjectOption[];
      error?: string;
    };
    if (data.ok) {
      setMarks(data.marks ?? []);
      const nextSubjects = data.subjects ?? [];
      setSubjects(nextSubjects);
      if (!subjectId && nextSubjects[0]) setSubjectId(nextSubjects[0].id);
    } else if (!res.ok) {
      setError(data.error || 'Could not load school marks.');
    }
  }, [subjectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/student/school-marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam_name: examName,
          subject_id: subjectId,
          exam_date: examDate,
          max_marks: Number(maxMarks),
          obtained_marks: Number(obtainedMarks),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not submit school mark.');
        return;
      }
      setNotice('Submitted school mark for teacher verification (status: PENDING).');
      setExamName('');
      setObtainedMarks('');
      await loadAll();
    } catch {
      setError('Network error while submitting school mark.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {notice && (
        <p className="rounded bg-[var(--status-ok-soft)] px-4 py-2 text-sm text-[var(--status-ok)]">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded bg-[var(--brand-crimson-soft)] px-4 py-2 text-sm text-[var(--brand-crimson)]">
          {error}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-lg font-semibold">Submit School Exam Mark</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            required
            minLength={2}
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            placeholder="Exam name (e.g., Half-Yearly Exam)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <select
            required
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {subjects.length === 0 && <option value="">No subjects</option>}
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            required
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="number"
            required
            min={0}
            max={maxMarks}
            step="0.5"
            value={obtainedMarks}
            onChange={(e) => setObtainedMarks(e.target.value)}
            placeholder="Marks obtained"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            type="number"
            required
            min={1}
            max={1000}
            value={maxMarks}
            onChange={(e) => setMaxMarks(Number(e.target.value))}
            placeholder="Maximum marks"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <button
            type="submit"
            disabled={saving || !subjectId}
            className="inline-flex h-11 items-center justify-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
          >
            {saving ? 'Submitting…' : 'Submit for Verification'}
          </button>
        </div>
      </form>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">
            Submitted School Marks ({marks.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Exam / Subject</th>
                <th className="px-5 py-3">Score</th>
                <th className="px-5 py-3">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {marks.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                    {m.examinations?.exam_date ?? '—'}
                  </td>
                  <td className="px-5 py-3">
                    <div className="font-medium">{m.examinations?.title ?? '—'}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {m.examinations?.subjects?.name ?? ''}
                    </div>
                  </td>
                  <td className="px-5 py-3 font-mono-num font-semibold">
                    {m.obtained_marks ?? '—'} / {m.max_marks}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-block rounded px-2 py-0.5 font-mono-num text-[11px] font-medium ${
                        STATUS_STYLE[m.verification_status] ??
                        'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {m.verification_status}
                    </span>
                  </td>
                </tr>
              ))}
              {marks.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    You have not submitted any school exam marks yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
