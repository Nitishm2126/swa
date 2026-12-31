'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, Loader2 } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { EmptyState } from '@/components/ui/empty-state';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface SessionOption {
  id: string;
  starts_at: string;
  batches: { name: string; code: string } | null;
  subjects: { name: string } | null;
}

interface RosterEntry {
  student_id: string;
  admission_no: string;
  full_name: string;
  username: string;
  parent_phone: string;
  status: AttendanceStatus;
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
    setError(null);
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
        method: 'POST',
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
      <div className="surface-card flex flex-wrap items-end gap-4 rounded-2xl p-5">
        <div className="min-w-[240px] flex-1">
          <label
            htmlFor="session-select"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-muted)]"
          >
            Batch Session
          </label>
          <select
            id="session-select"
            value={selectedId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedId(id);
              if (id) void loadRoster(id);
            }}
            className="input-field"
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
          className="btn-press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand-blue)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-50 dark:text-[#080e18]"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {saving ? 'Saving…' : 'Save Attendance'}
        </button>
      </div>

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="surface-card divide-y divide-[var(--border-rule)] overflow-hidden rounded-2xl">
        {roster.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CheckSquare}
              title="No enrolled students for this session"
              description="Once batches and sessions are assigned, tap Present / Absent / Late / Excused for each student here."
            />
          </div>
        ) : (
          roster.map((row) => (
            <div
              key={row.student_id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{row.full_name}</p>
                <p className="font-mono-num text-xs text-[var(--text-muted)]">
                  {row.admission_no} &middot; @{row.username} &middot; Parent: {row.parent_phone}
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
                      aria-pressed={active}
                      className={`btn-press h-10 rounded-lg border px-3 font-mono-num text-xs font-bold ${
                        active
                          ? opt === 'ABSENT'
                            ? 'border-[var(--brand-crimson)] bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                            : opt === 'LATE'
                              ? 'border-[var(--brand-gold)] bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]'
                              : opt === 'EXCUSED'
                                ? 'border-[var(--brand-blue)] bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]'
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
