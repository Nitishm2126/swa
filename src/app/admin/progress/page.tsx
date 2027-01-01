import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { Card, CardHeader } from '@/components/ui/card';
import { MetricBar, TableShell } from '@/components/ui/data-viz';
import { EmptyState } from '@/components/ui/empty-state';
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
      title="Progress Review"
      subtitle="Review daily staff teaching logs and syllabus completion % across batches."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-4">
        <Card>
          <form method="get" className="flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1 sm:flex-none">
              <label
                htmlFor="progress-batch"
                className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
              >
                Batch
              </label>
              <select id="progress-batch" name="batch" defaultValue={batch} className="input-field">
                <option value="">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[180px] flex-1 sm:flex-none">
              <label
                htmlFor="progress-subject"
                className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
              >
                Subject
              </label>
              <select
                id="progress-subject"
                name="subject"
                defaultValue={subject}
                className="input-field"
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
              className="portal-btn h-10 bg-[var(--accent-btn)] px-4 text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
            >
              Apply Filters
            </button>
            {(batch || subject) && (
              <Link
                href="/admin/progress"
                className="portal-btn h-10 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                Clear
              </Link>
            )}
          </form>
        </Card>

        {syllabusSummaries.length > 0 && (
          <Card>
            <CardHeader
              title="Latest Syllabus Completion"
              description="Derived from teaching logs"
            />
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {syllabusSummaries.map((item) => (
                <MetricBar
                  key={item.label}
                  label={item.label}
                  valueLabel={`${item.pct}%`}
                  percentage={item.pct}
                  tone="green"
                />
              ))}
            </div>
          </Card>
        )}

        <Card>
          <CardHeader
            title={`Teaching Progress Logs (${logs.length})`}
            description="Chronological daily entries submitted by faculty"
          />
          {logs.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={BookOpen}
                title="No teaching logs recorded yet"
                description="Once staff log daily topics and homework for their assigned batches, entries appear here."
              />
            </div>
          ) : (
            <div className="mt-4">
              <TableShell>
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Batch / Subject</th>
                      <th>Faculty</th>
                      <th>Topic &amp; Homework</th>
                      <th className="text-right">Syllabus %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((l) => (
                      <tr key={l.id}>
                        <td className="font-mono-num text-[12px] whitespace-nowrap text-[var(--text-secondary)]">
                          {l.taught_on}
                        </td>
                        <td className="text-[13px]">
                          <div className="font-medium text-[var(--text-primary)]">
                            {l.batch_name}
                          </div>
                          <div className="text-[12px] text-[var(--text-tertiary)]">
                            {l.subject_name}
                          </div>
                        </td>
                        <td className="text-[13px] text-[var(--text-secondary)]">{l.staff_name}</td>
                        <td className="text-[13px]">
                          <div className="font-medium text-[var(--text-primary)]">
                            {l.topic_covered}
                          </div>
                          {l.homework && (
                            <div className="text-[12px] text-[var(--text-tertiary)]">
                              HW: {l.homework}
                            </div>
                          )}
                        </td>
                        <td className="text-right font-mono-num text-[13px] font-medium">
                          {l.syllabus_percent !== null ? `${Math.round(l.syllabus_percent)}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableShell>
            </div>
          )}
        </Card>
      </div>
    </PortalShell>
  );
}
