'use client';

import { useCallback, useEffect, useState } from 'react';

interface PendingSchoolMark {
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
  students: {
    admission_no: string;
    profiles: { full_name: string } | null;
  } | null;
}

interface CorrectionRequestRow {
  id: string;
  mark_id: string;
  requested_marks: number;
  obtained_marks: number | null;
  max_marks: number;
  reason: string;
  created_at: string;
  exam_title: string;
  admission_no: string;
  student_name: string;
}

export function StaffVerifyPanel() {
  const [pending, setPending] = useState<PendingSchoolMark[]>([]);
  const [corrections, setCorrections] = useState<CorrectionRequestRow[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [correctionComments, setCorrectionComments] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPending = useCallback(async () => {
    const [res, corrRes] = await Promise.all([
      fetch('/api/staff/school-marks'),
      fetch('/api/student/school-marks/correction'),
    ]);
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

    if (corrRes.ok) {
      const corrJson = (await corrRes.json()) as {
        ok?: boolean;
        requests?: CorrectionRequestRow[];
      };
      if (corrJson.ok && corrJson.requests) {
        setCorrections(corrJson.requests);
      }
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

  async function handleCorrectionDecision(requestId: string, decision: 'APPROVED' | 'REJECTED') {
    setBusyId(requestId);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/student/school-marks/correction', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_id: requestId,
          decision,
          comment: correctionComments[requestId]?.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not resolve correction request.');
        return;
      }
      setNotice(`Correction request marked as ${decision}.`);
      await loadPending();
    } catch {
      setError('Network error while resolving correction request.');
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
                    {item.proof_storage_key && (
                      <a
                        href={`/api/student/school-marks/${item.id}/proof`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-3 rounded border border-[var(--brand-blue)]/40 px-2 py-0.5 font-sans text-[11px] font-medium hover:bg-[var(--brand-blue-soft)]"
                      >
                        View Report Proof
                      </a>
                    )}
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

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">
            Correction Requests Queue ({corrections.length})
          </h2>
        </div>

        {corrections.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-[var(--text-muted)]">
            No pending score correction requests.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-rule)]">
            {corrections.map((req) => (
              <div
                key={req.id}
                className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <p className="font-medium text-[var(--text-primary)]">
                    {req.student_name}{' '}
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      ({req.admission_no})
                    </span>
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {req.exam_title} &middot; Current:{' '}
                    <span className="font-mono-num font-semibold">
                      {req.obtained_marks ?? '—'} / {req.max_marks}
                    </span>{' '}
                    &rarr; Requested:{' '}
                    <span className="font-mono-num font-semibold text-[var(--brand-blue)]">
                      {req.requested_marks} / {req.max_marks}
                    </span>
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">Reason: {req.reason}</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    value={correctionComments[req.id] ?? ''}
                    onChange={(e) =>
                      setCorrectionComments((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Reviewer note (optional)"
                    className="h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs sm:w-56"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleCorrectionDecision(req.id, 'APPROVED')}
                      className="inline-flex h-10 items-center rounded-md bg-[var(--status-ok)] px-4 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleCorrectionDecision(req.id, 'REJECTED')}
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
