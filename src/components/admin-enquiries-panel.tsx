'use client';

import { useCallback, useEffect, useState } from 'react';

type EnquiryStatus = 'NEW' | 'CONTACTED' | 'ENROLLED' | 'CLOSED';

interface EnquiryRow {
  id: string;
  name: string;
  phone: string;
  grade: string | null;
  board: string | null;
  message: string;
  status: EnquiryStatus;
  created_at: string;
}

const STATUSES: EnquiryStatus[] = ['NEW', 'CONTACTED', 'ENROLLED', 'CLOSED'];

export function AdminEnquiriesPanel() {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/enquiries');
    const data = (await res.json()) as { ok?: boolean; enquiries?: EnquiryRow[] };
    if (data.ok && data.enquiries) setEnquiries(data.enquiries);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus(id: string, status: EnquiryStatus) {
    setNotice(null);
    const res = await fetch('/api/admin/enquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setNotice(`Updated enquiry to ${status}.`);
      await load();
    }
  }

  return (
    <div className="space-y-4">
      {notice && (
        <p className="rounded bg-[var(--status-ok-soft)] px-4 py-2 text-sm text-[var(--status-ok)]">
          {notice}
        </p>
      )}
      <div className="divide-y divide-[var(--border-rule)] rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        {enquiries.length === 0 ? (
          <p className="px-6 py-8 text-sm text-[var(--text-muted)]">No enquiries submitted yet.</p>
        ) : (
          enquiries.map((e) => (
            <div
              key={e.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1">
                <p className="font-medium text-[var(--text-primary)]">
                  {e.name}{' '}
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    ({e.phone})
                  </span>
                </p>
                <p className="text-xs font-medium text-[var(--brand-gold)]">
                  {e.grade || '—'} &middot; {e.board || '—'} &middot;{' '}
                  {new Date(e.created_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </p>
                <p className="text-sm text-[var(--text-secondary)]">{e.message}</p>
              </div>
              <select
                aria-label={`Status for ${e.name}`}
                value={e.status}
                onChange={(ev) => void updateStatus(e.id, ev.target.value as EnquiryStatus)}
                className="h-10 shrink-0 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-xs"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
