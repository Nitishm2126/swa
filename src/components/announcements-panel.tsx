'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  audience_role: string | null;
  batch_name: string | null;
  author_name: string;
  published_at: string;
  is_read: boolean;
}

interface OptionItem {
  id: string;
  name: string;
}

export function AnnouncementsPanel({ canPublish }: { canPublish: boolean }) {
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [batches, setBatches] = useState<OptionItem[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audienceRole, setAudienceRole] = useState<string>('');
  const [batchId, setBatchId] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const res = await fetch('/api/announcements');
    const data = (await res.json()) as { ok?: boolean; announcements?: AnnouncementRow[] };
    if (data.ok && data.announcements) setItems(data.announcements);

    if (canPublish) {
      const oRes = await fetch('/api/catalog/options');
      const oJson = (await oRes.json()) as { ok?: boolean; batches?: OptionItem[] };
      if (oJson.ok && oJson.batches) setBatches(oJson.batches);
    }
  }, [canPublish]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        body,
        audience_role: audienceRole || null,
        batch_id: batchId || null,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not publish announcement.');
      return;
    }
    setNotice('Announcement published.');
    setTitle('');
    setBody('');
    await loadAll();
  }

  async function markRead(id: string) {
    await fetch('/api/announcements', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ announcement_id: id }),
    });
    setItems((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: true } : a)));
  }

  return (
    <div className="space-y-6">
      {notice && (
        <p className="rounded-xl border border-[var(--status-ok)]/35 bg-[var(--status-ok-soft)] px-4 py-3 text-sm font-medium text-[var(--status-ok)]">
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[var(--brand-crimson)]/35 bg-[var(--brand-crimson-soft)] px-4 py-3 text-sm font-medium text-[var(--brand-crimson)]"
        >
          {error}
        </p>
      )}

      {canPublish && (
        <form onSubmit={handlePublish} className="surface-card space-y-3 rounded-2xl p-6">
          <h2 className="font-display text-lg font-extrabold">Publish Announcement</h2>
          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title"
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <textarea
            required
            rows={3}
            minLength={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Message details..."
            className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={audienceRole}
              onChange={(e) => setAudienceRole(e.target.value)}
              className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
            >
              <option value="">All roles</option>
              <option value="STUDENT">Students only</option>
              <option value="STAFF">Staff only</option>
              <option value="BUYER">Buyers only</option>
            </select>
            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
            >
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center rounded-md bg-[var(--brand-crimson)] px-5 text-sm font-bold text-white"
          >
            Publish Notice
          </button>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">
          Announcements ({items.filter((i) => !i.is_read).length} unread)
        </h2>
        {items.length === 0 ? (
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
            No announcements posted yet.
          </div>
        ) : (
          items.map((a) => (
            <article
              key={a.id}
              className={`rounded-lg border p-5 ${
                a.is_read
                  ? 'border-[var(--border-rule)] bg-[var(--bg-surface)]'
                  : 'border-[var(--brand-blue)]/40 bg-[var(--brand-blue-soft)]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {!a.is_read && (
                      <span className="mr-2 rounded bg-[var(--brand-crimson)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        New
                      </span>
                    )}
                    {a.title}
                  </h3>
                  <p className="mt-0.5 font-mono-num text-[11px] text-[var(--text-muted)]">
                    {a.author_name} &middot;{' '}
                    {new Date(a.published_at).toLocaleDateString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                    })}
                    {a.batch_name ? ` · ${a.batch_name}` : ''}
                    {a.audience_role ? ` · ${a.audience_role}` : ''}
                  </p>
                </div>
                {!a.is_read && (
                  <button
                    type="button"
                    onClick={() => void markRead(a.id)}
                    className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium"
                  >
                    Mark read
                  </button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                {a.body}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
