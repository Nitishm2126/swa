'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRightLeft, FileSpreadsheet, KeyRound, Search, UserPlus, Users } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';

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
  const [onboardTab, setOnboardTab] = useState<'single' | 'csv'>('single');

  // Single student form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [admissionNo, setAdmissionNo] = useState('');
  const [grade, setGrade] = useState(10);
  const [boardCode, setBoardCode] = useState<'MATRIC' | 'CBSE'>('MATRIC');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [batchId, setBatchId] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [creatingSingle, setCreatingSingle] = useState(false);

  // Bulk CSV state
  const [csv, setCsv] = useState(SAMPLE_CSV);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [boardFilter, setBoardFilter] = useState('ALL');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals (replacing window.prompt)
  const [resetTarget, setResetTarget] = useState<StudentRow | null>(null);
  const [resetTempPw, setResetTempPw] = useState('');
  const [transferTarget, setTransferTarget] = useState<StudentRow | null>(null);
  const [transferBatchId, setTransferBatchId] = useState('');
  const [modalBusy, setModalBusy] = useState(false);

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
    if (oData.ok && oData.batches) {
      setBatches(oData.batches);
      if (!transferBatchId && oData.batches[0]) setTransferBatchId(oData.batches[0].id);
    }
  }, [transferBatchId]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  async function handleSingleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setImportMsg(null);
    setError(null);
    setCreatingSingle(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          temp_password: tempPassword,
          full_name: fullName,
          admission_no: admissionNo,
          grade,
          board_code: boardCode,
          parent_name: parentName,
          parent_phone: parentPhone,
          school_name: schoolName,
          batch_id: batchId,
          consent_confirmed: consentConfirmed,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not create student account.');
        return;
      }
      setImportMsg(
        `Created student account @${username} (${admissionNo}) with DPDP consent logged.`,
      );
      setFullName('');
      setUsername('');
      setTempPassword('');
      setAdmissionNo('');
      setParentName('');
      setParentPhone('');
      setSchoolName('');
      setConsentConfirmed(false);
      await loadStudents();
    } catch {
      setError('Network error while creating student.');
    } finally {
      setCreatingSingle(false);
    }
  }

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

  async function toggleStatus(profileId: string, action: 'DEACTIVATE' | 'REACTIVATE') {
    setImportMsg(null);
    setError(null);
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, profile_id: profileId }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Action failed.');
      return;
    }
    setImportMsg(
      action === 'DEACTIVATE'
        ? 'Account deactivated and active sessions revoked immediately.'
        : 'Account reactivated.',
    );
    await loadStudents();
  }

  async function submitResetPassword(event: FormEvent) {
    event.preventDefault();
    if (!resetTarget) return;
    setModalBusy(true);
    setImportMsg(null);
    setError(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'RESET_PASSWORD',
          profile_id: resetTarget.profile_id,
          temp_password: resetTempPw,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not reset password.');
        return;
      }
      setImportMsg(
        `Temporary password set for @${resetTarget.profiles?.username ?? 'student'} (forced change on next login).`,
      );
      setResetTarget(null);
      setResetTempPw('');
    } finally {
      setModalBusy(false);
    }
  }

  async function submitTransferBatch(event: FormEvent) {
    event.preventDefault();
    if (!transferTarget || !transferBatchId) return;
    setModalBusy(true);
    setImportMsg(null);
    setError(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'TRANSFER_BATCH',
          profile_id: transferTarget.profile_id,
          batch_id: transferBatchId,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Batch transfer failed.');
        return;
      }
      setImportMsg(
        `Transferred ${transferTarget.profiles?.full_name ?? 'student'} to new batch (historical enrollment preserved).`,
      );
      setTransferTarget(null);
      await loadStudents();
    } finally {
      setModalBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {importMsg && <AlertBanner tone="success">{importMsg}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {/* Tabbed Onboarding Card: Single Student + Bulk CSV */}
      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] px-6 py-4">
          <div className="flex items-center gap-2">
            {onboardTab === 'single' ? (
              <UserPlus className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-4 w-4 text-[var(--brand-crimson)]" aria-hidden="true" />
            )}
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              Student Onboarding
            </h2>
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => setOnboardTab('single')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                onboardTab === 'single'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Single Student
            </button>
            <button
              type="button"
              onClick={() => setOnboardTab('csv')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                onboardTab === 'csv'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Bulk CSV Import
            </button>
          </div>
        </div>

        {onboardTab === 'single' ? (
          <form onSubmit={handleSingleCreate} className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <input
                required
                placeholder="Student Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field"
              />
              <input
                required
                placeholder="Admission No (SWA-2026-001)"
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value.toUpperCase())}
                className="input-field font-mono-num"
              />
              <input
                required
                placeholder="Username (e.g. arjun.10a)"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                className="input-field font-mono-num"
              />
              <input
                required
                minLength={6}
                placeholder="Temp Password (min 6)"
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                className="input-field font-mono-num"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-5">
              <select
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
              <select
                value={boardCode}
                onChange={(e) => setBoardCode(e.target.value as 'MATRIC' | 'CBSE')}
                className="input-field"
              >
                <option value="MATRIC">Matric</option>
                <option value="CBSE">CBSE</option>
              </select>
              <input
                required
                placeholder="Parent / Guardian Name"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="input-field"
              />
              <input
                required
                placeholder="Parent Phone (siblings ok)"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                className="input-field font-mono-num"
              />
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="input-field"
              >
                <option value="">Assign Batch (optional)</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <input
                  placeholder="School Name (optional)"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="input-field sm:w-64"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    required
                    checked={consentConfirmed}
                    onChange={(e) => setConsentConfirmed(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border-strong)]"
                  />
                  Parent/guardian DPDP consent verified
                </label>
              </div>
              <button
                type="submit"
                disabled={creatingSingle}
                className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--brand-blue)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 dark:text-[#080e18]"
              >
                {creatingSingle ? 'Creating…' : 'Create Student Account'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 p-6">
            <p className="text-xs text-[var(--text-secondary)]">
              Creates custom-username accounts with temporary passwords (forced change on first
              login) and DPDP parental consent records. Multiple siblings may share the same parent
              phone.
            </p>
            <textarea
              rows={5}
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 font-mono-num text-xs"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void runImport(true)}
                className="btn-press inline-flex h-11 items-center rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
              >
                Validate (Dry Run)
              </button>
              <button
                type="button"
                onClick={() => void runImport(false)}
                className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--brand-crimson)] px-4 text-sm font-bold text-white hover:bg-[var(--brand-crimson-hover)]"
              >
                Commit Import
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Student Directory Table */}
      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            Students ({filteredStudents.length} / {students.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, username, phone..."
                className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs sm:w-56"
              />
            </div>
            <select
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold"
            >
              <option value="ALL">All Boards</option>
              <option value="MATRIC">Matric</option>
              <option value="CBSE">CBSE</option>
            </select>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold"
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
              className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="ALUMNI">Alumni</option>
            </select>
          </div>
        </div>
        {filteredStudents.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No matching students"
              description="Adjust your filters or onboard students using Single Student or Bulk CSV Import above."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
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
                  <tr key={s.profile_id} className="hover:bg-[var(--bg-subtle)]/40">
                    <td className="px-5 py-3.5 font-mono-num text-xs font-semibold">
                      {s.admission_no}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/students/${s.profile_id}`}
                        className="font-bold text-[var(--brand-blue)] hover:underline"
                      >
                        {s.profiles?.full_name}
                      </Link>
                      <div className="font-mono-num text-xs text-[var(--text-muted)]">
                        @{s.profiles?.username} &middot; {s.parent_phone}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold">
                      {s.grade}th {s.boards?.code}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={s.profiles?.status === 'ACTIVE' ? 'green' : 'crimson'} mono>
                        {s.profiles?.status}
                      </Badge>
                    </td>
                    <td className="flex flex-wrap gap-1.5 px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(s);
                          setResetTempPw('');
                        }}
                        className="btn-press inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        <KeyRound className="h-3 w-3" aria-hidden="true" />
                        Reset PW
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransferTarget(s)}
                        className="btn-press inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        <ArrowRightLeft className="h-3 w-3" aria-hidden="true" />
                        Transfer
                      </button>
                      {s.profiles?.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => void toggleStatus(s.profile_id, 'DEACTIVATE')}
                          className="btn-press rounded-md border border-[var(--brand-crimson)]/40 px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-soft)]"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void toggleStatus(s.profile_id, 'REACTIVATE')}
                          className="btn-press rounded-md border border-[var(--status-ok)]/40 px-2.5 py-1 text-[11px] font-semibold text-[var(--status-ok)] hover:bg-[var(--status-ok-soft)]"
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

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Student Password"
        subtitle={`Issue a one-time temporary password for @${resetTarget?.profiles?.username ?? ''}.`}
        maxWidth="sm"
      >
        <form onSubmit={submitResetPassword} className="space-y-4">
          <div>
            <label htmlFor="stu-reset-pw" className="mb-1.5 block text-xs font-bold uppercase">
              Temporary Password (min 6 chars)
            </label>
            <input
              id="stu-reset-pw"
              type="text"
              required
              minLength={6}
              maxLength={64}
              value={resetTempPw}
              onChange={(e) => setResetTempPw(e.target.value)}
              placeholder="e.g., TempPass@2026"
              className="input-field font-mono-num"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="h-10 rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={modalBusy}
              className="btn-press h-10 rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white dark:text-[#080e18]"
            >
              {modalBusy ? 'Saving…' : 'Set Temp Password'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        title="Transfer Student Batch"
        subtitle={`Effective-dated transfer for ${transferTarget?.profiles?.full_name ?? ''} (preserves historical records).`}
        maxWidth="sm"
      >
        <form onSubmit={submitTransferBatch} className="space-y-4">
          <div>
            <label
              htmlFor="stu-transfer-batch"
              className="mb-1.5 block text-xs font-bold uppercase"
            >
              Target Batch
            </label>
            <select
              id="stu-transfer-batch"
              required
              value={transferBatchId}
              onChange={(e) => setTransferBatchId(e.target.value)}
              className="input-field"
            >
              {batches.length === 0 && <option value="">No active batches</option>}
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTransferTarget(null)}
              className="h-10 rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={modalBusy || !transferBatchId}
              className="btn-press h-10 rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white disabled:opacity-50 dark:text-[#080e18]"
            >
              {modalBusy ? 'Transferring…' : 'Confirm Transfer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
