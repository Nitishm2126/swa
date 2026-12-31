'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareMore, Phone, Search } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';

type EnquiryStatus = 'NEW' | 'CONTACTED' | 'ENROLLED' | 'CLOSED';

interface EnquiryRow {
  id: string;
  name: string;
  phone: string;
  grade: string | null;
  board: string | null;
  message: string;
  status: EnquiryStatus;
  internal_notes: string | null;
  created_at: string;
}

const STATUSES: EnquiryStatus[] = ['NEW', 'CONTACTED', 'ENROLLED', 'CLOSED'];

const STATUS_TONE: Record<EnquiryStatus, 'crimson' | 'blue' | 'green' | 'neutral'> = {
  NEW: 'crimson',
  CONTACTED: 'blue',
  ENROLLED: 'green',
  CLOSED: 'neutral',
};

export function AdminEnquiriesPanel() {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EnquiryStatus>('ALL');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/enquiries');
    const data = (await res.json()) as { ok?: boolean; enquiries?: EnquiryRow[] };
    if (data.ok && data.enquiries) {
      setEnquiries(data.enquiries);
      const map: Record<string, string> = {};
      for (const e of data.enquiries) {
        map[e.id] = e.internal_notes ?? '';
      }
      setNotesDraft(map);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${e.name} ${e.phone} ${e.grade ?? ''} ${e.board ?? ''} ${e.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, search, statusFilter]);

  async function saveEnquiry(id: string, status: EnquiryStatus, internalNotes?: string) {
    setNotice(null);
    setError(null);
    const res = await fetch('/api/admin/enquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        status,
        internal_notes: internalNotes ?? notesDraft[id] ?? '',
      }),
    });
    if (!res.ok) {
      setError('Could not update enquiry.');
      return;
    }
    setNotice(`Updated enquiry to ${status}.`);
    await load();
  }

  return (
    <div className="space-y-5">
      {notice && <AlertBanner tone="success">{notice}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', ...STATUSES] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                statusFilter === tab
                  ? 'bg-[var(--brand-blue)] text-white dark:text-[#080e18]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, board..."
            className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs sm:w-60"
          />
        </div>
      </div>

      <div className="surface-card divide-y divide-[var(--border-rule)] overflow-hidden rounded-2xl">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={MessageSquareMore}
              title="No enquiries found"
              description="Public callback enquiries from the website appear here automatically."
            />
          </div>
        ) : (
          filtered.map((e) => (
            <div key={e.id} className="space-y-3 p-5 hover:bg-[var(--bg-subtle)]/25">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-[var(--text-primary)]">{e.name}</p>
                    <Badge tone={STATUS_TONE[e.status]} mono>
                      {e.status}
                    </Badge>
                    <a
                      href={`tel:${e.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-[var(--brand-blue)] hover:underline"
                    >
                      <Phone className="h-3 w-3" aria-hidden="true" />
                      {e.phone}
                    </a>
                  </div>
                  <p className="text-xs font-semibold text-[var(--brand-gold)]">
                    {e.grade || '—'} &middot; {e.board || '—'} &middot;{' '}
                    {new Date(e.created_at).toLocaleDateString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                    })}
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">{e.message}</p>
                </div>

                <select
                  aria-label={`Status for ${e.name}`}
                  value={e.status}
                  onChange={(ev) =>
                    void saveEnquiry(e.id, ev.target.value as EnquiryStatus, notesDraft[e.id])
                  }
                  className="h-10 shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-xs font-semibold"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={notesDraft[e.id] ?? ''}
                  onChange={(ev) => setNotesDraft((prev) => ({ ...prev, [e.id]: ev.target.value }))}
                  placeholder="Add internal follow-up note..."
                  className="h-9 flex-1 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-canvas)] px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() => void saveEnquiry(e.id, e.status, notesDraft[e.id])}
                  className="btn-press h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  Save Note
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
