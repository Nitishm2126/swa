'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

interface StudentRow {
  profile_id: string;
  admission_no: string;
  grade: number;
  parent_name: string;
  parent_phone: string;
  boards: { code: string } | null;
  profiles: { username: string; full_name: string; status: string } | null;
}

interface BatchOption {
  id: string;
  name: string;
}

const SAMPLE_CSV =
  'username,temp_password,full_name,admission_no,grade,board_code,parent_name,parent_phone,consent_confirmed\n' +
  'arjun.10a,TempPass123,Arjun Kumar,SWA-2026-001,10,CBSE,Kumar S,+919876543210,true';

export function AdminStudentsPanel() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [csv, setCsv] = useState(SAMPLE_CSV);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [boardFilter, setBoardFilter] = useState('ALL');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (boardFilter !== 'ALL' && s.boards?.code !== boardFilter) return false;
      if (gradeFilter !== 'ALL' && String(s.grade) !== gradeFilter) return false;
      if (statusFilter !== 'ALL' && s.profiles?.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${s.admission_no} ${s.profiles?.full_name ?? ''} ${s.profiles?.username ?? ''} ${s.parent_phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, search, boardFilter, gradeFilter, statusFilter]);

  const loadStudents = useCallback(async () => {
    const [sRes, oRes] = await Promise.all([
      fetch('/api/admin/students'),
      fetch('/api/catalog/options'),
    ]);
    const data = (await sRes.json()) as { ok?: boolean; students?: StudentRow[] };
    const oData = (await oRes.json()) as { ok?: boolean; batches?: BatchOption[] };
    if (data.ok && data.students) setStudents(data.students);
    if (oData.ok && oData.batches) setBatches(oData.batches);
  }, []);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  async function runImport(dryRun: boolean, event?: FormEvent) {
    event?.preventDefault();
    setImportMsg(null);
    setError(null);
    const res = await fetch('/api/admin/students/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv, dryRun }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      validCount?: number;
      created?: number;
      errorCount?: number;
      preview?: Array<{ row: number; error?: string; valid: boolean }>;
    };
    if (!res.ok) {
      setError(data.error || 'Import failed.');
      return;
    }
    if (dryRun) {
      const firstErr = data.preview?.find((p) => !p.valid);
      setImportMsg(
        `Dry-run complete: ${data.validCount ?? 0} valid row(s), ${data.errorCount ?? 0} error(s).${firstErr ? ` First error: row ${firstErr.row} — ${firstErr.error}` : ''}`,
      );
      return;
    }
    setImportMsg(`Imported ${data.created ?? 0} student account(s).`);
    await loadStudents();
  }

  async function manageUser(
    profileId: string,
    action: 'DEACTIVATE' | 'REACTIVATE' | 'RESET_PASSWORD' | 'TRANSFER_BATCH',
  ) {
    setImportMsg(null);
    setError(null);
    let payload: Record<string, unknown> = { action, profile_id: profileId };

    if (action === 'RESET_PASSWORD') {
      const tempPassword = window.prompt('Enter new one-time temporary password (min 6 chars):');
      if (!tempPassword) return;
      payload = { ...payload, temp_password: tempPassword };
    } else if (action === 'TRANSFER_BATCH') {
      if (batches.length === 0) {
        setError('Create a batch first.');
        return;
      }
      const list = batches.map((b, i) => `${i + 1}. ${b.name}`).join('\n');
      const choice = window.prompt(`Select target batch number:\n${list}`);
      const idx = Number(choice) - 1;
      const target = batches[idx];
      if (!target) return;
      payload = { ...payload, batch_id: target.id };
    }

    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Action failed.');
      return;
    }
    setImportMsg(
      action === 'DEACTIVATE'
        ? 'Account deactivated and active sessions revoked immediately.'
        : action === 'REACTIVATE'
          ? 'Account reactivated.'
          : action === 'RESET_PASSWORD'
            ? 'Temporary password set (user must change on next login).'
            : 'Student transferred to new batch (history preserved).',
    );
    await loadStudents();
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Bulk CSV Student Import (with Dry-Run Preview)
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Creates custom-username accounts with temporary passwords (forced change on first login)
          and DPDP parental consent records. Multiple siblings may share the same parent phone.
        </p>
        {importMsg && (
          <p className="rounded bg-[var(--status-ok-soft)] px-3 py-2 text-sm text-[var(--status-ok)]">
            {importMsg}
          </p>
        )}
        {error && (
          <p className="rounded bg-[var(--brand-crimson-soft)] px-3 py-2 text-sm text-[var(--brand-crimson)]">
            {error}
          </p>
        )}
        <textarea
          rows={5}
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 font-mono-num text-xs"
        />
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void runImport(true)}
            className="inline-flex h-11 items-center rounded-md border border-[var(--border-strong)] px-4 text-sm font-medium"
          >
            Validate (Dry Run)
          </button>
          <button
            type="button"
            onClick={() => void runImport(false)}
            className="inline-flex h-11 items-center rounded-md bg-[var(--brand-crimson)] px-4 text-sm font-bold text-white"
          >
            Commit Import
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Students ({filteredStudents.length} / {students.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, username, phone..."
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs sm:w-56"
            />
            <select
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs"
            >
              <option value="ALL">All Boards</option>
              <option value="MATRIC">Matric</option>
              <option value="CBSE">CBSE</option>
            </select>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs"
            >
              <option value="ALL">All Classes</option>
              {[7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={String(g)}>
                  {g}th
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="ALUMNI">Alumni</option>
            </select>
          </div>
        </div>
        {filteredStudents.length === 0 ? (
          <p className="px-6 py-6 text-sm text-[var(--text-muted)]">
            No students match the current filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Admission No</th>
                  <th className="px-5 py-3">Name / User</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {filteredStudents.map((s) => (
                  <tr key={s.profile_id}>
                    <td className="px-5 py-3 font-mono-num text-xs">{s.admission_no}</td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/students/${s.profile_id}`}
                        className="font-semibold text-[var(--brand-blue)] hover:underline"
                      >
                        {s.profiles?.full_name}
                      </Link>
                      <div className="font-mono-num text-xs text-[var(--text-muted)]">
                        @{s.profiles?.username} &middot; {s.parent_phone}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {s.grade}th {s.boards?.code}
                    </td>
                    <td className="px-5 py-3 font-mono-num text-xs">{s.profiles?.status}</td>
                    <td className="flex flex-wrap gap-1.5 px-5 py-3">
                      <button
                        type="button"
                        onClick={() => void manageUser(s.profile_id, 'RESET_PASSWORD')}
                        className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] font-medium"
                      >
                        Reset PW
                      </button>
                      <button
                        type="button"
                        onClick={() => void manageUser(s.profile_id, 'TRANSFER_BATCH')}
                        className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] font-medium"
                      >
                        Transfer
                      </button>
                      {s.profiles?.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => void manageUser(s.profile_id, 'DEACTIVATE')}
                          className="rounded border border-[var(--brand-crimson)]/40 px-2 py-1 text-[11px] font-medium text-[var(--brand-crimson)]"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void manageUser(s.profile_id, 'REACTIVATE')}
                          className="rounded border border-[var(--status-ok)]/40 px-2 py-1 text-[11px] font-medium text-[var(--status-ok)]"
                        >
                          Reactivate
                        </button>
                      )}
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
