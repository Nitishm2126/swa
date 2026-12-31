'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';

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

const SESSION_TONE: Record<string, 'blue' | 'green' | 'gold' | 'crimson'> = {
  SCHEDULED: 'blue',
  COMPLETED: 'green',
  RESCHEDULED: 'gold',
  CANCELLED: 'crimson',
};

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

  // Reason modal replacing window.prompt
  const [statusModal, setStatusModal] = useState<{
    id: string;
    status: 'CANCELLED' | 'RESCHEDULED';
  } | null>(null);
  const [statusNote, setStatusNote] = useState('');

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

  async function updateStatus(
    id: string,
    status: 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED',
    note?: string,
  ) {
    setNotice(null);
    setError(null);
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
      {notice && <AlertBanner tone="success">{notice}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <form onSubmit={handleCreate} className="surface-card space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-2 border-b border-[var(--border-rule)] pb-3">
          <Plus className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold">Schedule Class Session</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            required
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="input-field"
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
            className="input-field"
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
            className="input-field"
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
            className="input-field font-mono-num text-xs"
          />
          <input
            type="datetime-local"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="input-field font-mono-num text-xs"
          />
          <input
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Room (e.g., Room A)"
            className="input-field"
          />
          <select
            value={repeatWeeks}
            onChange={(e) => setRepeatWeeks(Number(e.target.value))}
            aria-label="Repeat weekly"
            className="input-field text-xs font-semibold"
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
          className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--brand-crimson)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-crimson-hover)] disabled:opacity-50"
        >
          Schedule Session
        </button>
      </form>

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold">
            Scheduled Sessions ({sessions.length})
          </h2>
        </div>
        {sessions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CalendarDays}
              title="No sessions scheduled yet"
              description="Schedule single or recurring weekly classes above with automatic faculty & room conflict checks."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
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
                  <tr key={s.id} className="hover:bg-[var(--bg-subtle)]/30">
                    <td className="px-5 py-3.5 font-mono-num text-xs whitespace-nowrap">
                      {new Date(s.starts_at).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold">{s.batches?.name ?? '—'}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {s.subjects?.name ?? ''}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                      {s.staff_name ?? '—'} &middot; {s.room || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={SESSION_TONE[s.status] ?? 'blue'} mono>
                        {s.status}
                      </Badge>
                      {s.status_note && (
                        <div className="mt-1 text-[11px] italic text-[var(--text-muted)]">
                          {s.status_note}
                        </div>
                      )}
                    </td>
                    <td className="flex flex-wrap gap-1.5 px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void updateStatus(s.id, 'COMPLETED')}
                        className="rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        Complete
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusModal({ id: s.id, status: 'RESCHEDULED' });
                          setStatusNote('');
                        }}
                        className="rounded-md border border-[var(--brand-gold)]/50 px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-gold)] hover:bg-[var(--brand-gold-soft)]"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusModal({ id: s.id, status: 'CANCELLED' });
                          setStatusNote('');
                        }}
                        className="rounded-md border border-[var(--brand-crimson)]/40 px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-soft)]"
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(statusModal)}
        onClose={() => setStatusModal(null)}
        title={`Mark Session ${statusModal?.status ?? ''}`}
        subtitle="Provide a brief note shown to faculty and students on their timetable."
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!statusModal) return;
            void updateStatus(statusModal.id, statusModal.status, statusNote.trim() || undefined);
            setStatusModal(null);
          }}
          className="space-y-4"
        >
          <input
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            placeholder="Reason (e.g., Public holiday / Moved to Saturday 4 PM)"
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStatusModal(null)}
              className="h-10 rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold"
            >
              Back
            </button>
            <button
              type="submit"
              className="btn-press h-10 rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white dark:text-[#080e18]"
            >
              Confirm {statusModal?.status}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
