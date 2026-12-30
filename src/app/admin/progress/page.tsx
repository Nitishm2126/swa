import Link from 'next/link';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface ProgressRow {
  id: string;
  taught_on: string;
  topic_covered: string;
  lesson_description: string | null;
  syllabus_percent: number | null;
  homework: string | null;
  batch_name: string;
  subject_name: string;
  staff_name: string;
}

export default async function AdminProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string; subject?: string }>;
}) {
  const { profile } = await requireRole(['ADMIN']);
  const { batch = '', subject = '' } = await searchParams;
  const db = getDb();

  let logs: ProgressRow[] = [];
  let batches: Array<{ id: string; name: string }> = [];
  let subjects: Array<{ id: string; name: string }> = [];

  if (db) {
    const conditions: string[] = [];
    const bindings: string[] = [];
    if (batch) {
      conditions.push('pu.batch_id = ?');
      bindings.push(batch);
    }
    if (subject) {
      conditions.push('pu.subject_id = ?');
      bindings.push(subject);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [logRes, bRes, sRes] = await Promise.all([
      db
        .prepare(
          `SELECT pu.id, pu.taught_on, pu.topic_covered, pu.lesson_description,
                  pu.syllabus_percent, pu.homework,
                  b.name AS batch_name, sub.name AS subject_name, p.full_name AS staff_name
           FROM progress_updates pu
           JOIN batches b ON b.id = pu.batch_id
           JOIN subjects sub ON sub.id = pu.subject_id
           JOIN profiles p ON p.id = pu.staff_id
           ${whereClause}
           ORDER BY pu.taught_on DESC
           LIMIT 100`,
        )
        .bind(...bindings)
        .all<ProgressRow>(),
      db.prepare('SELECT id, name FROM batches ORDER BY name').all<{ id: string; name: string }>(),
      db.prepare('SELECT id, name FROM subjects ORDER BY name').all<{ id: string; name: string }>(),
    ]);
    logs = logRes.results ?? [];
    batches = bRes.results ?? [];
    subjects = sRes.results ?? [];
  }

  // Latest syllabus % per batch + subject
  const latestMap = new Map<string, { label: string; pct: number }>();
  for (const l of logs) {
    if (l.syllabus_percent === null) continue;
    const key = `${l.batch_name}::${l.subject_name}`;
    if (!latestMap.has(key)) {
      latestMap.set(key, {
        label: `${l.batch_name} — ${l.subject_name}`,
        pct: Math.round(l.syllabus_percent),
      });
    }
  }
  const syllabusSummaries = Array.from(latestMap.values());

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Academic Progress Review"
      subtitle="Review daily staff teaching logs and syllabus completion % across batches."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        <form
          method="get"
          className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4"
        >
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Batch
            </label>
            <select
              name="batch"
              defaultValue={batch}
              className="h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
            >
              <option value="">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Subject
            </label>
            <select
              name="subject"
              defaultValue={subject}
              className="h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex h-10 items-center rounded-md bg-[var(--brand-blue)] px-4 text-xs font-semibold text-white dark:text-[#0d131c]"
          >
            Filter
          </button>
          {(batch || subject) && (
            <Link
              href="/admin/progress"
              className="inline-flex h-10 items-center text-xs font-semibold text-[var(--brand-crimson)] hover:underline"
            >
              Clear
            </Link>
          )}
        </form>

        {syllabusSummaries.length > 0 && (
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-4 font-display text-base font-semibold">
              Latest Syllabus Completion
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {syllabusSummaries.map((item) => (
                <li key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{item.label}</span>
                    <span className="font-mono-num">{item.pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--status-ok)]"
                      style={{ width: `${Math.min(100, item.pct)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
          <div className="border-b border-[var(--border-rule)] px-5 py-3">
            <h2 className="font-display text-base font-semibold">
              Teaching Progress Logs ({logs.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Batch / Subject</th>
                  <th className="px-5 py-3">Faculty</th>
                  <th className="px-5 py-3">Topic &amp; Homework</th>
                  <th className="px-5 py-3">Syllabus %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                      {l.taught_on}
                    </td>
                    <td className="px-5 py-3 text-xs">
                      <div className="font-medium">{l.batch_name}</div>
                      <div className="text-[var(--text-muted)]">{l.subject_name}</div>
                    </td>
                    <td className="px-5 py-3 text-xs">{l.staff_name}</td>
                    <td className="px-5 py-3 text-xs">
                      <div className="font-medium">{l.topic_covered}</div>
                      {l.homework && (
                        <div className="text-[var(--text-muted)]">HW: {l.homework}</div>
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono-num text-xs font-semibold">
                      {l.syllabus_percent !== null ? `${Math.round(l.syllabus_percent)}%` : '—'}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                    >
                      No teaching logs recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
