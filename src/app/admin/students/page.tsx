import { Download } from 'lucide-react';
import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminStudentsPanel } from '@/components/admin-students-panel';
import { PortalShell } from '@/components/portal-shell';
import { Card, CardHeader } from '@/components/ui/card';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function AdminStudentsPage() {
  const { profile } = await requireRole(['ADMIN']);
  const db = getDb();

  let activeCount = 0;
  let inactiveCount = 0;
  if (db) {
    const res = await db
      .prepare(
        "SELECT status, COUNT(*) AS cnt FROM profiles WHERE role = 'STUDENT' GROUP BY status",
      )
      .all<{ status: string; cnt: number }>();
    for (const r of res.results ?? []) {
      if (r.status === 'ACTIVE') activeCount = Number(r.cnt ?? 0);
      else inactiveCount += Number(r.cnt ?? 0);
    }
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Students & CSV Import"
      subtitle="Provision individual or bulk student accounts with custom usernames, temporary passwords, and DPDP consent tracking."
      navItems={ADMIN_NAV}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-9 min-w-0">
          <AdminStudentsPanel />
        </div>
        <aside className="col-span-12 xl:col-span-3 space-y-4">
          <Card>
            <CardHeader title="Roster Summary" description="Current student accounts" />
            <dl className="mt-4 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-secondary)]">Active students</dt>
                <dd className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {activeCount}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-secondary)]">Inactive / Alumni</dt>
                <dd className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {inactiveCount}
                </dd>
              </div>
            </dl>
            <a
              href="/api/admin/exports?type=students"
              className="portal-btn mt-4 h-9 w-full justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <span>Export Students CSV</span>
              <Download className="h-4 w-4 text-[var(--text-tertiary)]" aria-hidden="true" />
            </a>
          </Card>

          <Card>
            <CardHeader title="CSV Column Guide" description="Keep exact header names" />
            <ul className="mt-3 space-y-2 text-[12px] text-[var(--text-secondary)]">
              <li>
                <code className="rounded bg-[var(--bg-input)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                  username
                </code>{' '}
                — unique login handle
              </li>
              <li>
                <code className="rounded bg-[var(--bg-input)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                  full_name
                </code>{' '}
                — student full name
              </li>
              <li>
                <code className="rounded bg-[var(--bg-input)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                  grade
                </code>{' '}
                — 7 to 12
              </li>
              <li>
                <code className="rounded bg-[var(--bg-input)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                  board_code
                </code>{' '}
                — MATRIC or CBSE
              </li>
              <li>
                <code className="rounded bg-[var(--bg-input)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                  parent_name / parent_phone
                </code>
              </li>
            </ul>
            <p className="mt-3 border-t border-[var(--border-rule)] pt-2.5 text-[11px] text-[var(--text-tertiary)]">
              Parent phone numbers may repeat for siblings. Run a dry-run preview before confirming
              import.
            </p>
          </Card>
        </aside>
      </div>
    </PortalShell>
  );
}
