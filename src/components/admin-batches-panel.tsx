'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Layers, Plus } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';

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
      {status && <AlertBanner tone="success">{status}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <form onSubmit={handleCreate} className="surface-card space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-2 border-b border-[var(--border-rule)] pb-3">
          <Plus className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            Create Batch
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="b-code" className="mb-1.5 block text-xs font-bold uppercase">
              Batch Code
            </label>
            <input
              id="b-code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="input-field font-mono-num"
            />
          </div>
          <div>
            <label htmlFor="b-name" className="mb-1.5 block text-xs font-bold uppercase">
              Batch Name
            </label>
            <input
              id="b-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="b-sched" className="mb-1.5 block text-xs font-bold uppercase">
              Timing (Editable)
            </label>
            <input
              id="b-sched"
              required
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="b-grade" className="mb-1.5 block text-xs font-bold uppercase">
              Grade
            </label>
            <select
              id="b-grade"
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="input-field"
            >
              {[7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={g}>
                  {g}th Standard
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="b-board" className="mb-1.5 block text-xs font-bold uppercase">
              Board
            </label>
            <select
              id="b-board"
              value={boardCode}
              onChange={(e) => setBoardCode(e.target.value as 'MATRIC' | 'CBSE')}
              className="input-field"
            >
              <option value="MATRIC">Matric</option>
              <option value="CBSE">CBSE</option>
            </select>
          </div>
          <div>
            <label htmlFor="b-cap" className="mb-1.5 block text-xs font-bold uppercase">
              Capacity
            </label>
            <input
              id="b-cap"
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="input-field font-mono-num"
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--brand-blue)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] dark:text-[#080e18]"
        >
          Add Batch
        </button>
      </form>

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            Active Batches ({batches.length})
          </h2>
        </div>
        {batches.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Layers}
              title="No batches created yet"
              description="Create your first batch above (default timing: 6:00 PM – 8:00 PM)."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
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
                  <tr key={b.id} className="hover:bg-[var(--bg-subtle)]/30">
                    <td className="px-5 py-3.5 font-mono-num text-xs font-bold">{b.code}</td>
                    <td className="px-5 py-3.5 font-semibold">{b.name}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone="gold" mono>
                        {b.boards?.code ?? '—'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[var(--text-secondary)]">
                      {b.schedule_summary ?? '—'}
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs font-semibold">
                      {b.capacity}
                    </td>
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
