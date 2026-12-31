'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';

interface AuditRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  new_values: Record<string, unknown> | null;
  profiles: { username: string; full_name: string } | null;
}

export function AdminAuditLogsPanel() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const loadLogs = useCallback(async () => {
    const params = new URLSearchParams();
    if (actor.trim()) params.set('actor', actor.trim());
    if (action.trim()) params.set('action', action.trim());
    if (entity.trim()) params.set('entity', entity.trim());
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const qs = params.toString();
    const res = await fetch(`/api/admin/audit-logs${qs ? `?${qs}` : ''}`);
    const data = (await res.json()) as { ok?: boolean; logs?: AuditRow[] };
    if (data.ok && data.logs) setLogs(data.logs);
  }, [actor, action, entity, from, to]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  function handleFilter(event: FormEvent) {
    event.preventDefault();
    void loadLogs();
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleFilter}
        className="surface-card grid gap-3 rounded-2xl p-4 sm:grid-cols-6"
      >
        <input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Actor username/name"
          className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
        />
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="Action (e.g. CREATE)"
          className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
        />
        <input
          value={entity}
          onChange={(e) => setEntity(e.target.value)}
          placeholder="Entity (e.g. materials)"
          className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
        />
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 font-mono-num text-xs"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 font-mono-num text-xs"
        />
        <button
          type="submit"
          className="btn-press inline-flex h-10 items-center justify-center rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white dark:text-[#080e18]"
        >
          Apply Filters
        </button>
      </form>

      <div className="surface-card overflow-x-auto rounded-2xl">
        {logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ScrollText}
              title="No audit entries found"
              description="Adjust your filters or date range to view append-only academy audit logs."
            />
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Time (IST)</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Entity</th>
                <th className="px-5 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {logs.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--bg-subtle)]/30">
                  <td className="whitespace-nowrap px-5 py-3 font-mono-num text-xs text-[var(--text-muted)]">
                    {new Date(row.created_at).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                    })}
                  </td>
                  <td className="px-5 py-3 font-mono-num text-xs">
                    @{row.profiles?.username ?? 'system'}
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone="blue" mono>
                      {row.action}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 font-mono-num text-xs">{row.entity_type}</td>
                  <td className="max-w-xs truncate px-5 py-3 font-mono-num text-[11px] text-[var(--text-muted)]">
                    {row.new_values ? JSON.stringify(row.new_values) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
