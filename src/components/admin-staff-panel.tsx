'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';

interface StaffRow {
  profile_id: string;
  specialization: string | null;
  profiles: {
    username: string;
    full_name: string;
    phone: string | null;
    email: string | null;
    status: string;
  } | null;
}

interface OptionItem {
  id: string;
  name: string;
  code?: string;
}

export function AdminStaffPanel() {
  const [staffList, setStaffList] = useState<StaffRow[]>([]);
  const [batches, setBatches] = useState<OptionItem[]>([]);
  const [subjects, setSubjects] = useState<OptionItem[]>([]);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [resetTarget, setResetTarget] = useState<StaffRow | null>(null);
  const [resetTempPw, setResetTempPw] = useState('');
  const [assignTarget, setAssignTarget] = useState<StaffRow | null>(null);
  const [assignBatchId, setAssignBatchId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<StaffRow | null>(null);
  const [modalBusy, setModalBusy] = useState(false);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffList.filter((s) => {
      if (statusFilter !== 'ALL' && s.profiles?.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${s.profiles?.full_name ?? ''} ${s.profiles?.username ?? ''} ${s.specialization ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [staffList, search, statusFilter]);

  const loadData = useCallback(async () => {
    const [sRes, oRes] = await Promise.all([
      fetch('/api/admin/staff'),
      fetch('/api/catalog/options'),
    ]);
    const sJson = (await sRes.json()) as { ok?: boolean; staff?: StaffRow[] };
    const oJson = (await oRes.json()) as {
      ok?: boolean;
      batches?: OptionItem[];
      subjects?: OptionItem[];
    };
    if (sJson.ok && sJson.staff) setStaffList(sJson.staff);
    if (oJson.ok) {
      const nb = oJson.batches ?? [];
      const ns = oJson.subjects ?? [];
      setBatches(nb);
      setSubjects(ns);
      if (!assignBatchId && nb[0]) setAssignBatchId(nb[0].id);
      if (!assignSubjectId && ns[0]) setAssignSubjectId(ns[0].id);
    }
  }, [assignBatchId, assignSubjectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          username,
          temp_password: tempPassword,
          phone,
          specialization,
          batch_id: batchId || undefined,
          subject_id: subjectId || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; username?: string };
      if (!res.ok) {
        setError(data.error || 'Could not create staff account.');
        return;
      }
      setStatus(
        `Created staff account @${data.username ?? username} (forced password change on first login).`,
      );
      setFullName('');
      setUsername('');
      setTempPassword('');
      setPhone('');
      setSpecialization('');
      await loadData();
    } catch {
      setError('Network error while creating staff account.');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(profileId: string, action: 'DEACTIVATE' | 'REACTIVATE') {
    setStatus(null);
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
    setStatus(
      action === 'DEACTIVATE'
        ? 'Staff account deactivated and active sessions revoked immediately.'
        : 'Staff account reactivated.',
    );
    await loadData();
  }

  async function submitResetPassword(event: FormEvent) {
    event.preventDefault();
    if (!resetTarget) return;
    setModalBusy(true);
    setError(null);
    setStatus(null);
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
      setStatus(
        `Temporary password updated for @${resetTarget.profiles?.username ?? 'staff'} (forced change on next login).`,
      );
      setResetTarget(null);
      setResetTempPw('');
    } finally {
      setModalBusy(false);
    }
  }

  async function submitAssignBatch(event: FormEvent) {
    event.preventDefault();
    if (!assignTarget || !assignBatchId || !assignSubjectId) return;
    setModalBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staff_id: assignTarget.profile_id,
          batch_id: assignBatchId,
          subject_id: assignSubjectId,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not assign batch.');
        return;
      }
      setStatus(`Assigned batch & subject to ${assignTarget.profiles?.full_name ?? 'faculty'}.`);
      setAssignTarget(null);
    } finally {
      setModalBusy(false);
    }
  }

  async function confirmDeleteStaff() {
    if (!deleteTarget) return;
    setModalBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile_id: deleteTarget.profile_id }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not delete staff account.');
        return;
      }
      setStatus(`Permanently deleted staff account @${deleteTarget.profiles?.username ?? ''}.`);
      setDeleteTarget(null);
      await loadData();
    } finally {
      setModalBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {status && <AlertBanner tone="success">{status}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <form onSubmit={handleSubmit} className="surface-card space-y-5 rounded-2xl p-6">
        <div className="flex items-center gap-2 border-b border-[var(--border-rule)] pb-3">
          <Plus className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            Add Faculty Member
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="stf-name" label="Full Name" required>
            <input
              id="stf-name"
              required
              placeholder="e.g., Kavitha Raman"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field"
            />
          </FormField>
          <FormField id="stf-user" label="Username" required>
            <input
              id="stf-user"
              required
              placeholder="kavitha.math"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              className="input-field font-mono-num"
            />
          </FormField>
          <FormField id="stf-pw" label="Temp Password" hint="Min 6 chars" required>
            <input
              id="stf-pw"
              required
              type="text"
              minLength={6}
              placeholder="TempPass@2026"
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
              className="input-field font-mono-num"
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField id="stf-phone" label="Phone Number" required>
            <input
              id="stf-phone"
              required
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field font-mono-num"
            />
          </FormField>
          <FormField id="stf-spec" label="Specialization" hint="Optional">
            <input
              id="stf-spec"
              placeholder="e.g., Mathematics"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="input-field"
            />
          </FormField>
          <FormField id="stf-batch" label="Assign Batch" hint="Optional">
            <select
              id="stf-batch"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              className="input-field"
            >
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="stf-subj" label="Assign Subject" hint="Optional">
            <select
              id="stf-subj"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="input-field"
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--accent-btn)] px-5 text-sm font-bold text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)] disabled:opacity-60"
        >
          {submitting ? 'Creating…' : 'Create Staff Account'}
        </button>
      </form>

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            Faculty ({filteredStaff.length} / {staffList.length})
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
                placeholder="Search faculty..."
                aria-label="Search faculty"
                className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs sm:w-52"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter faculty status"
              className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
        {filteredStaff.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={UserCheck}
              title="No faculty members found"
              description="Create a faculty account above or clear your search/status filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Username</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Specialization</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {filteredStaff.map((s) => (
                  <tr key={s.profile_id} className="hover:bg-[var(--bg-subtle)]/40">
                    <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                      {s.profiles?.full_name}
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[var(--text-secondary)]">
                      @{s.profiles?.username}
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs">
                      {s.profiles?.phone ?? '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                      {s.specialization ?? '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={s.profiles?.status === 'ACTIVE' ? 'green' : 'crimson'} dot mono>
                        {s.profiles?.status}
                      </Badge>
                    </td>
                    <td className="flex flex-wrap gap-1.5 px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setAssignTarget(s)}
                        className="btn-press rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        Assign Batch
                      </button>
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
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
                        aria-label={`Delete staff ${s.profiles?.full_name ?? ''}`}
                        className="btn-press inline-flex items-center gap-1 rounded-md border border-[var(--status-danger)]/45 px-2.5 py-1 text-[11px] font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Delete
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
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Staff Password"
        subtitle={`Set a one-time temporary password for @${resetTarget?.profiles?.username ?? ''}.`}
        maxWidth="sm"
      >
        <form onSubmit={submitResetPassword} className="space-y-4">
          <FormField id="staff-reset-pw" label="Temporary Password" hint="Min 6 chars" required>
            <input
              id="staff-reset-pw"
              type="text"
              required
              minLength={6}
              maxLength={64}
              value={resetTempPw}
              onChange={(e) => setResetTempPw(e.target.value)}
              placeholder="e.g., TempPass@2026"
              className="input-field font-mono-num"
            />
          </FormField>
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
              className="btn-press h-10 rounded-lg bg-[var(--accent-btn)] px-4 text-xs font-bold text-[var(--accent-btn-fg)]"
            >
              {modalBusy ? 'Saving…' : 'Set Temp Password'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title="Assign Batch & Subject"
        subtitle={`Grant effective-dated access for ${assignTarget?.profiles?.full_name ?? ''}.`}
        maxWidth="sm"
      >
        <form onSubmit={submitAssignBatch} className="space-y-4">
          <FormField id="staff-assign-batch" label="Batch" required>
            <select
              id="staff-assign-batch"
              required
              value={assignBatchId}
              onChange={(e) => setAssignBatchId(e.target.value)}
              className="input-field"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="staff-assign-subject" label="Subject" required>
            <select
              id="staff-assign-subject"
              required
              value={assignSubjectId}
              onChange={(e) => setAssignSubjectId(e.target.value)}
              className="input-field"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAssignTarget(null)}
              className="h-10 rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={modalBusy || !assignBatchId || !assignSubjectId}
              className="btn-press h-10 rounded-lg bg-[var(--accent-btn)] px-4 text-xs font-bold text-[var(--accent-btn-fg)] disabled:opacity-50"
            >
              {modalBusy ? 'Assigning…' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete Staff Account: ${deleteTarget?.profiles?.full_name ?? ''}?`}
        description={`This will permanently delete the Staff account @${deleteTarget?.profiles?.username ?? ''}. This action cannot be undone. Accounts with linked attendance, sessions, marks, or quiz records cannot be deleted — use Deactivate instead.`}
        confirmLabel="Delete Permanently"
        cancelLabel="Cancel"
        tone="danger"
        loading={modalBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDeleteStaff()}
      />
    </div>
  );
}
