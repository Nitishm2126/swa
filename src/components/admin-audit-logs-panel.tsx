'use client';

import { useEffect, useState } from 'react';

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

  useEffect(() => {
    void fetch('/api/admin/audit-logs')
      .then((res) => res.json() as Promise<{ ok?: boolean; logs?: AuditRow[] }>)
      .then((data) => {
        if (data.ok && data.logs) setLogs(data.logs);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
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
            <tr key={row.id}>
              <td className="whitespace-nowrap px-5 py-3 font-mono-num text-xs text-[var(--text-muted)]">
                {new Date(row.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
              </td>
              <td className="px-5 py-3 font-mono-num text-xs">
                @{row.profiles?.username ?? 'system'}
              </td>
              <td className="px-5 py-3 font-mono-num text-xs font-medium">{row.action}</td>
              <td className="px-5 py-3 font-mono-num text-xs">{row.entity_type}</td>
              <td className="max-w-xs truncate px-5 py-3 font-mono-num text-[11px] text-[var(--text-muted)]">
                {row.new_values ? JSON.stringify(row.new_values) : '—'}
              </td>
            </tr>
          ))}
          {logs.length === 0 && (
            <tr>
              <td colSpan={5} className="px-5 py-6 text-center text-sm text-[var(--text-muted)]">
                No audit entries recorded yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
