'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface OptionItem {
  id: string;
  code?: string;
  name: string;
  grade?: number;
}

interface ProgressRow {
  id: string;
  taught_on: string;
  topic_covered: string;
  lesson_description: string | null;
  syllabus_percent: number | null;
  homework: string | null;
  remarks: string | null;
  batches: { name: string; code: string } | null;
  subjects: { name: string } | null;
}

export function StaffProgressPanel() {
  const [batches, setBatches] = useState<OptionItem[]>([]);
  const [subjects, setSubjects] = useState<OptionItem[]>([]);
  const [updates, setUpdates] = useState<ProgressRow[]>([]);

  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [taughtOn, setTaughtOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [topicCovered, setTopicCovered] = useState('');
  const [lessonDescription, setLessonDescription] = useState('');
  const [syllabusPercent, setSyllabusPercent] = useState('');
  const [homework, setHomework] = useState('');
  const [remarks, setRemarks] = useState('');

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [oRes, pRes] = await Promise.all([
      fetch('/api/catalog/options'),
      fetch('/api/staff/progress'),
    ]);
    const oJson = (await oRes.json()) as {
      ok?: boolean;
      batches?: OptionItem[];
      subjects?: OptionItem[];
    };
    const pJson = (await pRes.json()) as { ok?: boolean; updates?: ProgressRow[] };

    if (oJson.ok) {
      const nextBatches = oJson.batches ?? [];
      const nextSubjects = oJson.subjects ?? [];
      setBatches(nextBatches);
      setSubjects(nextSubjects);
      if (!batchId && nextBatches[0]) setBatchId(nextBatches[0].id);
      if (!subjectId && nextSubjects[0]) setSubjectId(nextSubjects[0].id);
    }
    if (pJson.ok && pJson.updates) {
      setUpdates(pJson.updates);
    }
  }, [batchId, subjectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        batch_id: batchId,
        subject_id: subjectId,
        taught_on: taughtOn,
        topic_covered: topicCovered,
        lesson_description: lessonDescription,
        homework,
        remarks,
      };
      if (syllabusPercent.trim() !== '') {
        payload.syllabus_percent = Number(syllabusPercent);
      }

      const res = await fetch('/api/staff/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save teaching progress.');
        return;
      }
      setNotice(`Saved progress update "${topicCovered}".`);
      setTopicCovered('');
      setLessonDescription('');
      setSyllabusPercent('');
      setHomework('');
      setRemarks('');
      await loadAll();
    } catch {
      setError('Network error while saving progress.');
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
        <h2 className="font-display text-lg font-semibold">Log Today&apos;s Lesson</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            required
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {batches.length === 0 && <option value="">No active batches</option>}
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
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
            value={taughtOn}
            onChange={(e) => setTaughtOn(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <input
            required
            minLength={2}
            value={topicCovered}
            onChange={(e) => setTopicCovered(e.target.value)}
            placeholder="Topic covered (e.g., Quadratic Equations — Factorization)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <input
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={syllabusPercent}
            onChange={(e) => setSyllabusPercent(e.target.value)}
            placeholder="Syllabus % (opt)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
        </div>

        <textarea
          rows={2}
          value={lessonDescription}
          onChange={(e) => setLessonDescription(e.target.value)}
          placeholder="Lesson description / key concepts covered (optional)"
          className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={homework}
            onChange={(e) => setHomework(e.target.value)}
            placeholder="Homework assigned (optional)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <input
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Remarks / follow-up needed (optional)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !batchId || !subjectId}
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
        >
          {saving ? 'Saving…' : 'Save Progress Update'}
        </button>
      </form>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">Recent Logs ({updates.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Batch / Subject</th>
                <th className="px-5 py-3">Topic Covered</th>
                <th className="px-5 py-3">Syllabus %</th>
                <th className="px-5 py-3">Homework</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {updates.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                    {u.taught_on}
                  </td>
                  <td className="px-5 py-3">
                    <div className="font-medium">{u.batches?.name ?? '—'}</div>
                    <div className="text-xs text-[var(--text-muted)]">{u.subjects?.name ?? ''}</div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="font-medium">{u.topic_covered}</div>
                    {u.lesson_description && (
                      <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {u.lesson_description}
                      </div>
                    )}
                    {u.remarks && (
                      <div className="mt-0.5 text-xs italic text-[var(--text-muted)]">
                        Note: {u.remarks}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3 font-mono-num text-xs">
                    {u.syllabus_percent !== null ? `${u.syllabus_percent}%` : '—'}
                  </td>
                  <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">
                    {u.homework || '—'}
                  </td>
                </tr>
              ))}
              {updates.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    No teaching progress updates logged yet.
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
