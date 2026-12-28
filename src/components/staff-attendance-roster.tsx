'use client';

import { useCallback, useEffect, useState } from 'react';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface SessionOption {
  id: string;
  starts_at: string;
  batches: { id: string; code: string; name: string } | null;
  subjects: { id: string; name: string } | null;
}

interface RosterEntry {
  student_id: string;
  status: AttendanceStatus;
  student: {
    admission_no: string;
    parent_phone: string;
    profiles: { full_name: string; username: string } | null;
  } | null;
}

const STATUS_OPTS: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

export function StaffAttendanceRoster() {
  const [sessions, setSessions] = useState<SessionOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadRoster = useCallback(async (sessionId: string) => {
    const res = await fetch(`/api/staff/sessions/${sessionId}/attendance`);
    const data = (await res.json()) as { ok?: boolean; roster?: RosterEntry[]; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not load roster.');
      return;
    }
    setRoster(data.roster ?? []);
  }, []);

  useEffect(() => {
    void fetch('/api/staff/sessions')
      .then((res) => res.json() as Promise<{ ok?: boolean; sessions?: SessionOption[] }>)
      .then((data) => {
        if (!data.ok || !data.sessions?.length) return;
        setSessions(data.sessions);
        const first = data.sessions[0];
        if (first) {
          setSelectedId(first.id);
          void loadRoster(first.id);
        }
      })
      .catch(() => {});
  }, [loadRoster]);

  function setStatus(studentId: string, next: AttendanceStatus) {
    setRoster((prev) =>
      prev.map((row) => (row.student_id === studentId ? { ...row, status: next } : row)),
    );
  }

  async function saveRoster() {
    if (!selectedId || roster.length === 0) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/staff/sessions/${selectedId}/attendance`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: roster.map((r) => ({ student_id: r.student_id, status: r.status })),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; savedCount?: number; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save attendance.');
        return;
      }
      setMessage(`Saved attendance for ${data.savedCount ?? roster.length} student(s) (audited).`);
    } catch {
      setError('Network error while saving attendance.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
        <div className="min-w-[240px] flex-1">
          <label
            htmlFor="session-select"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]"
          >
            Batch Session
          </label>
          <select
            id="session-select"
            value={selectedId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedId(id);
              void loadRoster(id);
            }}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {sessions.length === 0 && <option value="">No sessions scheduled yet</option>}
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.batches?.name ?? 'Batch'} — {s.subjects?.name ?? 'Subject'} (
                {new Date(s.starts_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={saving || roster.length === 0}
          onClick={() => void saveRoster()}
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
        >
          {saving ? 'Saving…' : 'Save Attendance'}
        </button>
      </div>

      {message && (
        <p className="rounded-md bg-[var(--status-ok-soft)] px-4 py-2.5 text-sm text-[var(--status-ok)]">
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-md bg-[var(--brand-crimson-soft)] px-4 py-2.5 text-sm text-[var(--brand-crimson)]"
        >
          {error}
        </p>
      )}

      <div className="divide-y divide-[var(--border-rule)] rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        {roster.length === 0 ? (
          <p className="px-6 py-8 text-sm text-[var(--text-muted)]">
            No enrolled students found for the selected session. Once Supabase is connected and
            batches/sessions exist, tap Present / Absent right here.
          </p>
        ) : (
          roster.map((row) => (
            <div
              key={row.student_id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {row.student?.profiles?.full_name ?? 'Student'}
                </p>
                <p className="font-mono-num text-xs text-[var(--text-muted)]">
                  {row.student?.admission_no} &middot; Parent: {row.student?.parent_phone}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTS.map((opt) => {
                  const active = row.status === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStatus(row.student_id, opt)}
                      className={`h-10 rounded-md border px-3 font-mono-num text-xs font-semibold transition-colors ${
                        active
                          ? opt === 'ABSENT'
                            ? 'border-[var(--brand-crimson)] bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                            : opt === 'LATE'
                              ? 'border-[var(--brand-gold)] bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]'
                              : 'border-[var(--status-ok)] bg-[var(--status-ok-soft)] text-[var(--status-ok)]'
                          : 'border-[var(--border-rule)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
