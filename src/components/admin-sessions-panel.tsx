'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface OptionItem {
  id: string;
  name: string;
  code?: string;
}

interface SessionRow {
  id: string;
  starts_at: string;
  ends_at: string;
  room: string | null;
  status: string;
  status_note: string | null;
  staff_name?: string;
  batches: { name: string; code: string } | null;
  subjects: { name: string } | null;
}

export function AdminSessionsPanel() {
  const [batches, setBatches] = useState<OptionItem[]>([]);
  const [subjects, setSubjects] = useState<OptionItem[]>([]);
  const [staff, setStaff] = useState<OptionItem[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);

  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [startsAt, setStartsAt] = useState(() => {
    const d = new Date();
    d.setHours(18, 0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const [endsAt, setEndsAt] = useState(() => {
    const d = new Date();
    d.setHours(20, 0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const [room, setRoom] = useState('Room A');
  const [repeatWeeks, setRepeatWeeks] = useState(1);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [oRes, sRes] = await Promise.all([
      fetch('/api/catalog/options'),
      fetch('/api/staff/sessions'),
    ]);
    const oJson = (await oRes.json()) as {
      ok?: boolean;
      batches?: OptionItem[];
      subjects?: OptionItem[];
      staff?: OptionItem[];
    };
    const sJson = (await sRes.json()) as { ok?: boolean; sessions?: SessionRow[] };

    if (oJson.ok) {
      const nb = oJson.batches ?? [];
      const ns = oJson.subjects ?? [];
      const nf = oJson.staff ?? [];
      setBatches(nb);
      setSubjects(ns);
      setStaff(nf);
      if (!batchId && nb[0]) setBatchId(nb[0].id);
      if (!subjectId && ns[0]) setSubjectId(ns[0].id);
      if (!staffId && nf[0]) setStaffId(nf[0].id);
    }
    if (sJson.ok && sJson.sessions) setSessions(sJson.sessions);
  }, [batchId, subjectId, staffId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch('/api/staff/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        batch_id: batchId,
        subject_id: subjectId,
        staff_id: staffId,
        starts_at: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        room,
        repeat_weeks: repeatWeeks,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      createdCount?: number;
      skippedWeeks?: number[];
    };
    if (!res.ok) {
      setError(data.error || 'Could not schedule session.');
      return;
    }
    const count = data.createdCount ?? 1;
    const skipped = data.skippedWeeks?.length
      ? ` (skipped conflicting week(s): ${data.skippedWeeks.join(', ')})`
      : '';
    setNotice(`Scheduled ${count} class session(s)${skipped}.`);
    await loadAll();
  }

  async function updateStatus(id: string, status: 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED') {
    setNotice(null);
    setError(null);
    const note =
      status === 'CANCELLED' || status === 'RESCHEDULED'
        ? (window.prompt(`Reason for marking ${status}:`) ?? '')
        : undefined;
    const res = await fetch('/api/staff/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, status_note: note }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error || 'Could not update session.');
      return;
    }
    setNotice(`Session updated to ${status}.`);
    await loadAll();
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
        onSubmit={handleCreate}
        className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-lg font-semibold">Schedule Class Session</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            required
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {batches.length === 0 && <option value="">Create a batch first</option>}
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            required
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            required
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {staff.length === 0 && <option value="">Add faculty first</option>}
            {staff.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            type="datetime-local"
            required
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-xs"
          />
          <input
            type="datetime-local"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-xs"
          />
          <input
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Room (e.g., Room A)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <select
            value={repeatWeeks}
            onChange={(e) => setRepeatWeeks(Number(e.target.value))}
            aria-label="Repeat weekly"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
          >
            <option value={1}>Single session</option>
            <option value={4}>Repeat weekly (4 wks)</option>
            <option value={8}>Repeat weekly (8 wks)</option>
            <option value={12}>Repeat weekly (12 wks)</option>
            <option value={16}>Repeat weekly (16 wks)</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={!batchId || !staffId}
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-crimson)] px-5 text-sm font-bold text-white disabled:opacity-50"
        >
          Schedule Session
        </button>
      </form>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">
            Scheduled Sessions ({sessions.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Date / Time (IST)</th>
                <th className="px-5 py-3">Batch &amp; Subject</th>
                <th className="px-5 py-3">Faculty / Room</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                    {new Date(s.starts_at).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-5 py-3">
                    <div className="font-medium">{s.batches?.name ?? '—'}</div>
                    <div className="text-xs text-[var(--text-muted)]">{s.subjects?.name ?? ''}</div>
                  </td>
                  <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">
                    {s.staff_name ?? '—'} &middot; {s.room || '—'}
                  </td>
                  <td className="px-5 py-3 font-mono-num text-xs">
                    {s.status}
                    {s.status_note && (
                      <div className="text-[11px] italic text-[var(--text-muted)]">
                        {s.status_note}
                      </div>
                    )}
                  </td>
                  <td className="flex flex-wrap gap-1.5 px-5 py-3">
                    <button
                      type="button"
                      onClick={() => void updateStatus(s.id, 'COMPLETED')}
                      className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] font-medium"
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateStatus(s.id, 'RESCHEDULED')}
                      className="rounded border border-[var(--brand-gold)]/50 px-2 py-1 text-[11px] font-medium text-[var(--brand-gold)]"
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateStatus(s.id, 'CANCELLED')}
                      className="rounded border border-[var(--brand-crimson)]/40 px-2 py-1 text-[11px] font-medium text-[var(--brand-crimson)]"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    No sessions scheduled yet.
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
