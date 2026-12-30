'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';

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
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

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
      setBatches(oJson.batches ?? []);
      setSubjects(oJson.subjects ?? []);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setError(null);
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
    setStatus(`Created staff account @${data.username} (forced password change on first login).`);
    setFullName('');
    setUsername('');
    setTempPassword('');
    setPhone('');
    setSpecialization('');
    await loadData();
  }

  async function manageStaff(
    profileId: string,
    action: 'DEACTIVATE' | 'REACTIVATE' | 'RESET_PASSWORD',
  ) {
    setStatus(null);
    setError(null);
    let payload: Record<string, unknown> = { action, profile_id: profileId };
    if (action === 'RESET_PASSWORD') {
      const tempPassword = window.prompt('Enter new one-time temporary password (min 6 chars):');
      if (!tempPassword) return;
      payload = { ...payload, temp_password: tempPassword };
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
    setStatus(
      action === 'DEACTIVATE'
        ? 'Staff account deactivated and active sessions revoked.'
        : action === 'REACTIVATE'
          ? 'Staff account reactivated.'
          : 'Temporary password reset (forced change on next login).',
    );
    await loadData();
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Add Faculty Member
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
          <input
            required
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <input
            required
            placeholder="Username (e.g. kavitha.math)"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            required
            type="text"
            placeholder="Temp password (min 6)"
            value={tempPassword}
            onChange={(e) => setTempPassword(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <input
            required
            placeholder="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            placeholder="Specialization"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <select
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            <option value="">Assign batch (optional)</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            <option value="">Assign subject (optional)</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white dark:text-[#0d131c]"
        >
          Create Staff Account
        </button>
      </form>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">
            Faculty ({filteredStaff.length} / {staffList.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search faculty..."
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs sm:w-48"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
        {filteredStaff.length === 0 ? (
          <p className="px-6 py-6 text-sm text-[var(--text-muted)]">
            No faculty members match the current filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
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
                  <tr key={s.profile_id}>
                    <td className="px-5 py-3 font-medium">{s.profiles?.full_name}</td>
                    <td className="px-5 py-3 font-mono-num text-xs">@{s.profiles?.username}</td>
                    <td className="px-5 py-3 font-mono-num text-xs">{s.profiles?.phone ?? '—'}</td>
                    <td className="px-5 py-3 text-xs">{s.specialization ?? '—'}</td>
                    <td className="px-5 py-3 font-mono-num text-xs">{s.profiles?.status}</td>
                    <td className="flex flex-wrap gap-1.5 px-5 py-3">
                      <button
                        type="button"
                        onClick={() => void manageStaff(s.profile_id, 'RESET_PASSWORD')}
                        className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] font-medium"
                      >
                        Reset PW
                      </button>
                      {s.profiles?.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => void manageStaff(s.profile_id, 'DEACTIVATE')}
                          className="rounded border border-[var(--brand-crimson)]/40 px-2 py-1 text-[11px] font-medium text-[var(--brand-crimson)]"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void manageStaff(s.profile_id, 'REACTIVATE')}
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
