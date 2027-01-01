'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';

interface YearRow {
  id: string;
  label: string;
  starts_on: string;
  ends_on: string;
  is_current: number;
}

interface BoardRow {
  id: string;
  code: string;
  name: string;
}

interface SubjectRow {
  id: string;
  code: string;
  name: string;
  is_active: number;
}

export function AdminAcademicsPanel() {
  const [years, setYears] = useState<YearRow[]>([]);
  const [boards, setBoards] = useState<BoardRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);

  const [yearLabel, setYearLabel] = useState('');
  const [yearStart, setYearStart] = useState('2027-04-01');
  const [yearEnd, setYearEnd] = useState('2028-03-31');

  const [boardCode, setBoardCode] = useState('');
  const [boardName, setBoardName] = useState('');

  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const res = await fetch('/api/admin/academics');
    const data = (await res.json()) as {
      ok?: boolean;
      years?: YearRow[];
      boards?: BoardRow[];
      subjects?: SubjectRow[];
    };
    if (data.ok) {
      setYears(data.years ?? []);
      setBoards(data.boards ?? []);
      setSubjects(data.subjects ?? []);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function postItem(payload: Record<string, unknown>, successMsg: string, reset: () => void) {
    setNotice(null);
    setError(null);
    const res = await fetch('/api/admin/academics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not save academic entry.');
      return;
    }
    setNotice(successMsg);
    reset();
    await loadAll();
  }

  async function patchItem(payload: Record<string, unknown>, successMsg: string) {
    setNotice(null);
    setError(null);
    const res = await fetch('/api/admin/academics', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setError('Update failed.');
      return;
    }
    setNotice(successMsg);
    await loadAll();
  }

  return (
    <div className="space-y-6">
      {notice && <AlertBanner tone="success">{notice}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <section className="surface-card space-y-4 rounded-2xl p-6">
        <h2 className="font-display text-lg font-extrabold">Academic Years</h2>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void postItem(
              { kind: 'year', label: yearLabel, starts_on: yearStart, ends_on: yearEnd },
              `Added academic year ${yearLabel}.`,
              () => setYearLabel(''),
            );
          }}
          className="grid gap-3 sm:grid-cols-4"
        >
          <input
            required
            aria-label="Academic year label"
            placeholder="Label (e.g., 2027-28)"
            value={yearLabel}
            onChange={(e) => setYearLabel(e.target.value)}
            className="input-field"
          />
          <input
            type="date"
            required
            aria-label="Academic year start date"
            value={yearStart}
            onChange={(e) => setYearStart(e.target.value)}
            className="input-field font-mono-num text-xs"
          />
          <input
            type="date"
            required
            aria-label="Academic year end date"
            value={yearEnd}
            onChange={(e) => setYearEnd(e.target.value)}
            className="input-field font-mono-num text-xs"
          />
          <button
            type="submit"
            className="btn-press inline-flex h-11 items-center justify-center rounded-lg bg-[var(--accent-btn)] px-4 text-xs font-bold text-[var(--accent-btn-fg)]"
          >
            Add Year
          </button>
        </form>
        <ul className="divide-y divide-[var(--border-rule)] text-sm">
          {years.map((y) => (
            <li key={y.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span>
                <span className="font-bold">{y.label}</span>{' '}
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  ({y.starts_on} → {y.ends_on})
                </span>
              </span>
              {y.is_current ? (
                <Badge tone="green" mono>
                  Current
                </Badge>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    void patchItem(
                      { kind: 'set_current_year', id: y.id },
                      `Set ${y.label} as current academic year.`,
                    )
                  }
                  className="btn-press rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  Set Current
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface-card space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-lg font-extrabold">Boards</h2>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void postItem(
                { kind: 'board', code: boardCode, name: boardName },
                `Added board ${boardName}.`,
                () => {
                  setBoardCode('');
                  setBoardName('');
                },
              );
            }}
            className="grid gap-2 sm:grid-cols-[120px_1fr_auto]"
          >
            <input
              required
              aria-label="Board code"
              placeholder="Code (ICSE)"
              value={boardCode}
              onChange={(e) => setBoardCode(e.target.value.toUpperCase())}
              className="input-field font-mono-num text-xs"
            />
            <input
              required
              aria-label="Full board name"
              placeholder="Full board name"
              value={boardName}
              onChange={(e) => setBoardName(e.target.value)}
              className="input-field"
            />
            <button
              type="submit"
              className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--accent-btn)] px-4 text-xs font-bold text-[var(--accent-btn-fg)]"
            >
              Add
            </button>
          </form>
          <ul className="divide-y divide-[var(--border-rule)] text-sm">
            {boards.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-2.5">
                <span className="font-semibold">{b.name}</span>
                <Badge tone="neutral" mono>
                  {b.code}
                </Badge>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface-card space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-lg font-extrabold">Subjects</h2>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void postItem(
                { kind: 'subject', code: subjectCode, name: subjectName },
                `Added subject ${subjectName}.`,
                () => {
                  setSubjectCode('');
                  setSubjectName('');
                },
              );
            }}
            className="grid gap-2 sm:grid-cols-[120px_1fr_auto]"
          >
            <input
              required
              aria-label="Subject code"
              placeholder="Code (CS)"
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
              className="input-field font-mono-num text-xs"
            />
            <input
              required
              aria-label="Subject name"
              placeholder="Subject name"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="input-field"
            />
            <button
              type="submit"
              className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--accent-btn)] px-4 text-xs font-bold text-[var(--accent-btn-fg)]"
            >
              Add
            </button>
          </form>
          <ul className="divide-y divide-[var(--border-rule)] text-sm">
            {subjects.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 py-2.5">
                <span>
                  <span className="font-semibold">{s.name}</span>{' '}
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">({s.code})</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void patchItem(
                      { kind: 'toggle_subject', id: s.id, is_active: !s.is_active },
                      `${s.name} marked ${s.is_active ? 'inactive' : 'active'}.`,
                    )
                  }
                  className="btn-press rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  {s.is_active ? 'Disable' : 'Enable'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
