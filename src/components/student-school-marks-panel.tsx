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
  proof_storage_key: string | null;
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

  const [correctionMarkId, setCorrectionMarkId] = useState<string | null>(null);
  const [requestedMarks, setRequestedMarks] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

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

  async function handleProofUpload(markId: string, file: File | undefined) {
    if (!file) return;
    setNotice(null);
    setError(null);
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/student/school-marks/${markId}/proof`, {
      method: 'POST',
      body: form,
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not upload report-card proof.');
      return;
    }
    setNotice('Report-card proof uploaded securely.');
    await loadAll();
  }

  async function handleCorrectionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!correctionMarkId) return;
    setSubmittingCorrection(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/student/school-marks/correction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mark_id: correctionMarkId,
          requested_marks: Number(requestedMarks),
          reason: correctionReason.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not submit correction request.');
        return;
      }
      setNotice('Correction request sent to your teacher for review.');
      setCorrectionMarkId(null);
      setRequestedMarks('');
      setCorrectionReason('');
      await loadAll();
    } catch {
      setError('Network error while submitting correction request.');
    } finally {
      setSubmittingCorrection(false);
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
                <th className="px-5 py-3">Action</th>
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
                  <td className="flex flex-wrap items-center gap-2 px-5 py-3">
                    {m.proof_storage_key ? (
                      <a
                        href={`/api/student/school-marks/${m.id}/proof`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded border border-[var(--brand-blue)]/40 px-2.5 py-1 text-xs font-medium text-[var(--brand-blue)] hover:bg-[var(--brand-blue-soft)]"
                      >
                        View Proof
                      </a>
                    ) : (
                      <label className="cursor-pointer rounded border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]">
                        Upload Proof
                        <input
                          type="file"
                          accept="application/pdf,image/png,image/jpeg"
                          className="hidden"
                          onChange={(e) => void handleProofUpload(m.id, e.target.files?.[0])}
                        />
                      </label>
                    )}
                    {m.verification_status === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCorrectionMarkId(m.id);
                          setRequestedMarks(String(m.obtained_marks ?? ''));
                          setCorrectionReason('');
                        }}
                        className="rounded border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                      >
                        Request Correction
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {marks.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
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

      {correctionMarkId && (
        <form
          onSubmit={handleCorrectionSubmit}
          className="space-y-3 rounded-lg border border-[var(--brand-blue)]/40 bg-[var(--brand-blue-soft)] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Request Score Correction
            </h3>
            <button
              type="button"
              onClick={() => setCorrectionMarkId(null)}
              className="text-xs font-medium text-[var(--text-secondary)] underline"
            >
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
            <input
              type="number"
              required
              min={0}
              step="0.5"
              value={requestedMarks}
              onChange={(e) => setRequestedMarks(e.target.value)}
              placeholder="Corrected mark"
              className="h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
            />
            <input
              required
              minLength={5}
              maxLength={500}
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Reason for correction (e.g., revaluation updated paper score)"
              className="h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submittingCorrection}
            className="inline-flex h-10 items-center rounded-md bg-[var(--brand-blue)] px-4 text-xs font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
          >
            {submittingCorrection ? 'Sending…' : 'Send Correction Request'}
          </button>
        </form>
      )}
    </div>
  );
}
