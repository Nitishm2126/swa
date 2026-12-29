'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface OptionItem {
  id: string;
  code?: string;
  name: string;
}

interface ExamRow {
  id: string;
  title: string;
  exam_date: string;
  max_marks: number;
  pass_marks: number | null;
  is_published: boolean;
  batch_id: string | null;
  batches: { name: string; code: string } | null;
  subjects: { name: string } | null;
}

interface MarkEntry {
  student_id: string;
  admission_no: string;
  full_name: string;
  is_absent: boolean;
  obtained_marks: string;
}

interface RawMarkRow {
  student_id: string;
  obtained_marks: number | null;
  is_absent: boolean;
  students: { admission_no: string; profiles: { full_name: string } | null } | null;
}

interface RawRosterRow {
  student_id: string;
  students: { admission_no: string; profiles: { full_name: string } | null } | null;
}

export function StaffMarksPanel() {
  const [batches, setBatches] = useState<OptionItem[]>([]);
  const [subjects, setSubjects] = useState<OptionItem[]>([]);
  const [exams, setExams] = useState<ExamRow[]>([]);

  const [title, setTitle] = useState('');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [maxMarks, setMaxMarks] = useState(50);
  const [passMarks, setPassMarks] = useState(20);
  const [isPublished, setIsPublished] = useState(true);

  const [selectedExam, setSelectedExam] = useState<ExamRow | null>(null);
  const [entries, setEntries] = useState<MarkEntry[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [savingMarks, setSavingMarks] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [oRes, eRes] = await Promise.all([
      fetch('/api/catalog/options'),
      fetch('/api/staff/exams'),
    ]);
    const oJson = (await oRes.json()) as {
      ok?: boolean;
      batches?: OptionItem[];
      subjects?: OptionItem[];
    };
    const eJson = (await eRes.json()) as { ok?: boolean; exams?: ExamRow[] };

    if (oJson.ok) {
      const nextBatches = oJson.batches ?? [];
      const nextSubjects = oJson.subjects ?? [];
      setBatches(nextBatches);
      setSubjects(nextSubjects);
      if (!batchId && nextBatches[0]) setBatchId(nextBatches[0].id);
      if (!subjectId && nextSubjects[0]) setSubjectId(nextSubjects[0].id);
    }
    if (eJson.ok && eJson.exams) {
      setExams(eJson.exams);
    }
  }, [batchId, subjectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreateExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch('/api/staff/exams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        batch_id: batchId,
        subject_id: subjectId,
        exam_date: examDate,
        max_marks: maxMarks,
        pass_marks: passMarks,
        is_published: isPublished,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string; exam?: ExamRow };
    if (!res.ok) {
      setError(data.error || 'Could not create tuition test.');
      return;
    }
    setNotice(`Created tuition test "${title}".`);
    setTitle('');
    await loadAll();
    if (data.exam) {
      void openExam(data.exam);
    }
  }

  async function openExam(exam: ExamRow) {
    setSelectedExam(exam);
    setLoadingRoster(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/staff/exams/${exam.id}/marks`);
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        marks?: RawMarkRow[];
        roster?: RawRosterRow[];
      };
      if (!res.ok) {
        setError(data.error || 'Could not load exam roster.');
        setEntries([]);
        return;
      }

      const map = new Map<string, MarkEntry>();
      for (const r of data.roster ?? []) {
        map.set(r.student_id, {
          student_id: r.student_id,
          admission_no: r.students?.admission_no ?? '—',
          full_name: r.students?.profiles?.full_name ?? 'Student',
          is_absent: false,
          obtained_marks: '',
        });
      }
      for (const m of data.marks ?? []) {
        map.set(m.student_id, {
          student_id: m.student_id,
          admission_no: m.students?.admission_no ?? map.get(m.student_id)?.admission_no ?? '—',
          full_name:
            m.students?.profiles?.full_name ?? map.get(m.student_id)?.full_name ?? 'Student',
          is_absent: m.is_absent,
          obtained_marks: m.is_absent || m.obtained_marks === null ? '' : String(m.obtained_marks),
        });
      }
      setEntries(
        Array.from(map.values()).sort((a, b) => a.admission_no.localeCompare(b.admission_no)),
      );
    } catch {
      setError('Network error while loading exam marks.');
    } finally {
      setLoadingRoster(false);
    }
  }

  async function handleSaveMarks() {
    if (!selectedExam) return;
    setSavingMarks(true);
    setNotice(null);
    setError(null);

    const payloadEntries: Array<{
      student_id: string;
      is_absent: boolean;
      obtained_marks: number | null;
    }> = [];

    for (const row of entries) {
      if (row.is_absent) {
        payloadEntries.push({
          student_id: row.student_id,
          is_absent: true,
          obtained_marks: null,
        });
        continue;
      }
      if (row.obtained_marks.trim() === '') continue;
      const num = Number(row.obtained_marks);
      if (Number.isNaN(num) || num < 0 || num > selectedExam.max_marks) {
        setError(`Marks for ${row.full_name} must be between 0 and ${selectedExam.max_marks}.`);
        setSavingMarks(false);
        return;
      }
      payloadEntries.push({
        student_id: row.student_id,
        is_absent: false,
        obtained_marks: num,
      });
    }

    if (payloadEntries.length === 0) {
      setError('Enter marks or mark absent for at least one student before saving.');
      setSavingMarks(false);
      return;
    }

    try {
      const res = await fetch(`/api/staff/exams/${selectedExam.id}/marks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: payloadEntries }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; savedCount?: number };
      if (!res.ok) {
        setError(data.error || 'Could not save marks.');
        return;
      }
      setNotice(`Saved marks for ${data.savedCount ?? payloadEntries.length} student(s).`);
    } catch {
      setError('Network error while saving marks.');
    } finally {
      setSavingMarks(false);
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
        onSubmit={handleCreateExam}
        className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-lg font-semibold">Create Tuition Test</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Test title (e.g., Unit Test 3 — Algebra)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <select
            required
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {batches.length === 0 && <option value="">No batches</option>}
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
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <input
            type="date"
            required
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            type="number"
            required
            min={1}
            max={1000}
            value={maxMarks}
            onChange={(e) => setMaxMarks(Number(e.target.value))}
            placeholder="Max marks"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            type="number"
            min={0}
            max={1000}
            value={passMarks}
            onChange={(e) => setPassMarks(Number(e.target.value))}
            placeholder="Pass marks"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <label className="flex h-11 items-center gap-2 rounded-md border border-[var(--border-rule)] px-3 text-sm">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Publish to students
          </label>
        </div>

        <button
          type="submit"
          disabled={!batchId || !subjectId}
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
        >
          Create Test &amp; Enter Marks
        </button>
      </form>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">Tuition Tests ({exams.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Title</th>
                <th className="px-5 py-3">Batch / Subject</th>
                <th className="px-5 py-3">Max</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {exams.map((ex) => (
                <tr key={ex.id}>
                  <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                    {ex.exam_date}
                  </td>
                  <td className="px-5 py-3 font-medium">
                    {ex.title}
                    {!ex.is_published && (
                      <span className="ml-2 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">
                        DRAFT
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">
                    {ex.batches?.name ?? '—'} &middot; {ex.subjects?.name ?? '—'}
                  </td>
                  <td className="px-5 py-3 font-mono-num text-xs">{ex.max_marks}</td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => void openExam(ex)}
                      className="rounded border border-[var(--border-strong)] px-3 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      {selectedExam?.id === ex.id ? 'Editing' : 'Enter / Edit Marks'}
                    </button>
                  </td>
                </tr>
              ))}
              {exams.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    No tuition tests created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedExam && (
        <section className="rounded-lg border border-[var(--brand-blue)] bg-[var(--bg-surface)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] px-6 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold">{selectedExam.title}</h2>
              <p className="font-mono-num text-xs text-[var(--text-muted)]">
                Max marks: {selectedExam.max_marks} &middot; Absent stays distinct from 0
              </p>
            </div>
            <button
              type="button"
              disabled={savingMarks || entries.length === 0}
              onClick={() => void handleSaveMarks()}
              className="inline-flex h-10 items-center rounded-md bg-[var(--brand-blue)] px-4 text-xs font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
            >
              {savingMarks ? 'Saving…' : 'Save Marks Grid'}
            </button>
          </div>
          {loadingRoster ? (
            <p className="p-6 text-sm text-[var(--text-muted)]">Loading batch roster…</p>
          ) : entries.length === 0 ? (
            <p className="p-6 text-sm text-[var(--text-muted)]">
              No students are actively enrolled in this test&apos;s batch yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="px-5 py-3">Admission No</th>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Absent</th>
                    <th className="px-5 py-3">Marks (out of {selectedExam.max_marks})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-rule)]">
                  {entries.map((row, idx) => (
                    <tr key={row.student_id}>
                      <td className="px-5 py-3 font-mono-num text-xs">{row.admission_no}</td>
                      <td className="px-5 py-3 font-medium">{row.full_name}</td>
                      <td className="px-5 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Mark ${row.full_name} absent`}
                          checked={row.is_absent}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setEntries((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      is_absent: checked,
                                      obtained_marks: checked ? '' : item.obtained_marks,
                                    }
                                  : item,
                              ),
                            );
                          }}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="number"
                          min={0}
                          max={selectedExam.max_marks}
                          step="0.5"
                          disabled={row.is_absent}
                          value={row.obtained_marks}
                          onChange={(e) => {
                            const value = e.target.value;
                            setEntries((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, obtained_marks: value } : item,
                              ),
                            );
                          }}
                          placeholder={row.is_absent ? 'ABSENT' : '0'}
                          className="h-10 w-28 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-muted)]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
