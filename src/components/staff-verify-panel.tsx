'use client';

import { useCallback, useEffect, useState } from 'react';

interface PendingSchoolMark {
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
  students: {
    admission_no: string;
    profiles: { full_name: string } | null;
  } | null;
}

export function StaffVerifyPanel() {
  const [pending, setPending] = useState<PendingSchoolMark[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPending = useCallback(async () => {
    const res = await fetch('/api/staff/school-marks');
    const data = (await res.json()) as {
      ok?: boolean;
      pending?: PendingSchoolMark[];
      error?: string;
    };
    if (data.ok && data.pending) {
      setPending(data.pending);
    } else if (!res.ok) {
      setError(data.error || 'Could not load pending school marks.');
    }
  }, []);

  useEffect(() => {
    void loadPending();
  }, [loadPending]);

  async function handleDecision(markId: string, decision: 'APPROVED' | 'REJECTED') {
    setBusyId(markId);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/staff/school-marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mark_id: markId,
          decision,
          comment: comments[markId]?.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not record verification decision.');
        return;
      }
      setNotice(`Marked school exam submission as ${decision}.`);
      await loadPending();
    } catch {
      setError('Network error while verifying mark.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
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

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">
            Pending Verification Queue ({pending.length})
          </h2>
        </div>

        {pending.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-[var(--text-muted)]">
            All caught up — no pending school examination marks to verify.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-rule)]">
            {pending.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <p className="font-medium text-[var(--text-primary)]">
                    {item.students?.profiles?.full_name ?? 'Student'}{' '}
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      ({item.students?.admission_no ?? '—'})
                    </span>
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {item.examinations?.title ?? 'School Exam'} &middot;{' '}
                    {item.examinations?.subjects?.name ?? 'Subject'} &middot;{' '}
                    <span className="font-mono-num text-xs">
                      {item.examinations?.exam_date ?? ''}
                    </span>
                  </p>
                  <p className="font-mono-num text-sm font-semibold text-[var(--brand-blue)]">
                    Score: {item.obtained_marks ?? '—'} / {item.max_marks}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    value={comments[item.id] ?? ''}
                    onChange={(e) =>
                      setComments((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Reviewer comment (optional)"
                    className="h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs sm:w-56"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDecision(item.id, 'APPROVED')}
                      className="inline-flex h-10 items-center rounded-md bg-[var(--status-ok)] px-4 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDecision(item.id, 'REJECTED')}
                      className="inline-flex h-10 items-center rounded-md bg-[var(--brand-crimson)] px-4 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
