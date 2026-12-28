'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface StudentRow {
  profile_id: string;
  admission_no: string;
  grade: number;
  parent_name: string;
  parent_phone: string;
  boards: { code: string } | null;
  profiles: { username: string; full_name: string; status: string } | null;
}

const SAMPLE_CSV =
  'username,temp_password,full_name,admission_no,grade,board_code,parent_name,parent_phone,consent_confirmed\n' +
  'arjun.10a,TempPass123,Arjun Kumar,SWA-2026-001,10,CBSE,Kumar S,+919876543210,true';

export function AdminStudentsPanel() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [csv, setCsv] = useState(SAMPLE_CSV);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadStudents = useCallback(async () => {
    const res = await fetch('/api/admin/students');
    const data = (await res.json()) as { ok?: boolean; students?: StudentRow[] };
    if (data.ok && data.students) setStudents(data.students);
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
      createdCount?: number;
      errors?: Array<{ row: number; error: string }>;
    };
    if (!res.ok) {
      setError(data.error || 'Import failed.');
      return;
    }
    if (dryRun) {
      const errCount = data.errors?.length ?? 0;
      setImportMsg(
        `Dry-run complete: ${data.validCount ?? 0} valid row(s), ${errCount} error(s).${errCount ? ` First error: row ${data.errors?.[0]?.row} — ${data.errors?.[0]?.error}` : ''}`,
      );
      return;
    }
    setImportMsg(`Imported ${data.createdCount ?? 0} student account(s).`);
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
            className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-4 text-sm font-semibold text-white dark:text-[#0d131c]"
          >
            Commit Import
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Students ({students.length})
          </h2>
        </div>
        {students.length === 0 ? (
          <p className="px-6 py-6 text-sm text-[var(--text-muted)]">
            No students enrolled yet. Connect Supabase to load or import students.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Admission No</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Username</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Parent Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {students.map((s) => (
                  <tr key={s.profile_id}>
                    <td className="px-5 py-3 font-mono-num text-xs">{s.admission_no}</td>
                    <td className="px-5 py-3">{s.profiles?.full_name}</td>
                    <td className="px-5 py-3 font-mono-num text-xs">@{s.profiles?.username}</td>
                    <td className="px-5 py-3">
                      {s.grade}th {s.boards?.code}
                    </td>
                    <td className="px-5 py-3 font-mono-num text-xs">{s.parent_phone}</td>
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
