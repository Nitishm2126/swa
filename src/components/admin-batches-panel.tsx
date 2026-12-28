'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface BatchRow {
  id: string;
  code: string;
  name: string;
  grade: number;
  capacity: number;
  schedule_summary: string | null;
  boards: { code: string; name: string } | null;
}

export function AdminBatchesPanel() {
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [code, setCode] = useState('10-CBSE-EVE-26');
  const [name, setName] = useState('10th CBSE Evening');
  const [grade, setGrade] = useState(10);
  const [boardCode, setBoardCode] = useState<'MATRIC' | 'CBSE'>('CBSE');
  const [capacity, setCapacity] = useState(35);
  const [schedule, setSchedule] = useState('6:00 PM – 8:00 PM');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBatches = useCallback(async () => {
    const res = await fetch('/api/admin/batches');
    const data = (await res.json()) as { ok?: boolean; batches?: BatchRow[]; error?: string };
    if (data.ok && data.batches) {
      setBatches(data.batches);
    }
  }, []);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setError(null);
    const res = await fetch('/api/admin/batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        name,
        grade,
        board_code: boardCode,
        capacity,
        schedule_summary: schedule,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not create batch.');
      return;
    }
    setStatus(`Created batch ${code}.`);
    await loadBatches();
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Create Batch
        </h2>
        {status && (
          <p className="rounded bg-[var(--status-ok-soft)] px-3 py-2 text-sm text-[var(--status-ok)]">
            {status}
          </p>
        )}
        {error && (
          <p className="rounded bg-[var(--brand-crimson-soft)] px-3 py-2 text-sm text-[var(--brand-crimson)]">
            {error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="b-code" className="mb-1 block text-xs font-medium">
              Batch Code
            </label>
            <input
              id="b-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
            />
          </div>
          <div>
            <label htmlFor="b-name" className="mb-1 block text-xs font-medium">
              Batch Name
            </label>
            <input
              id="b-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="b-sched" className="mb-1 block text-xs font-medium">
              Timing (Editable)
            </label>
            <input
              id="b-sched"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="b-grade" className="mb-1 block text-xs font-medium">
              Grade
            </label>
            <select
              id="b-grade"
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
            >
              {[7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={g}>
                  {g}th Standard
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="b-board" className="mb-1 block text-xs font-medium">
              Board
            </label>
            <select
              id="b-board"
              value={boardCode}
              onChange={(e) => setBoardCode(e.target.value as 'MATRIC' | 'CBSE')}
              className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
            >
              <option value="MATRIC">Matric</option>
              <option value="CBSE">CBSE</option>
            </select>
          </div>
          <div>
            <label htmlFor="b-cap" className="mb-1 block text-xs font-medium">
              Capacity
            </label>
            <input
              id="b-cap"
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white dark:text-[#0d131c]"
        >
          Add Batch
        </button>
      </form>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Active Batches ({batches.length})
          </h2>
        </div>
        {batches.length === 0 ? (
          <p className="px-6 py-6 text-sm text-[var(--text-muted)]">
            No batches yet. Connect Supabase and create your first batch above (default timing: 6:00
            PM – 8:00 PM).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Board</th>
                  <th className="px-5 py-3">Timing</th>
                  <th className="px-5 py-3">Cap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3 font-mono-num text-xs font-medium">{b.code}</td>
                    <td className="px-5 py-3">{b.name}</td>
                    <td className="px-5 py-3">{b.boards?.code ?? '—'}</td>
                    <td className="px-5 py-3 font-mono-num text-xs">{b.schedule_summary ?? '—'}</td>
                    <td className="px-5 py-3 font-mono-num text-xs">{b.capacity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
