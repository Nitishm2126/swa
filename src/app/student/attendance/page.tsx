import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface AttendanceRow {
  id: string;
  status: string;
  recorded_at: string;
  batch_name: string;
  subject_name: string;
  starts_at: string | null;
}

const BADGE_STYLE: Record<string, string> = {
  PRESENT: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
  LATE: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]',
  ABSENT: 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]',
  EXCUSED: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]',
};

export default async function StudentAttendancePage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const db = getDb();

  let records: AttendanceRow[] = [];
  if (db) {
    const { results } = await db
      .prepare(
        `SELECT a.id, a.status, a.recorded_at, b.name AS batch_name, sub.name AS subject_name, s.starts_at
         FROM attendance_records a
         JOIN batches b ON b.id = a.batch_id
         JOIN subjects sub ON sub.id = a.subject_id
         LEFT JOIN sessions s ON s.id = a.session_id
         WHERE a.student_id = ?
         ORDER BY a.recorded_at DESC
         LIMIT 100`,
      )
      .bind(userId)
      .all<AttendanceRow>();
    records = results ?? [];
  }

  const total = records.length;
  const present = records.filter((r) => r.status === 'PRESENT').length;
  const late = records.filter((r) => r.status === 'LATE').length;
  const absent = records.filter((r) => r.status === 'ABSENT').length;
  const pct = total > 0 ? Math.round(((present + late) / total) * 100) : null;

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Attendance History"
      subtitle="Read-only record of your classroom attendance marked by faculty."
      navItems={STUDENT_NAV}
    >
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Attendance %</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold">
              {pct !== null ? `${pct}%` : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Present</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--status-ok)]">
              {present}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Late</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--brand-gold)]">
              {late}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Absent</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--brand-crimson)]">
              {absent}
            </p>
          </div>
        </div>

        <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Date (IST)</th>
                  <th className="px-5 py-3">Batch</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                      {new Date(r.starts_at ?? r.recorded_at).toLocaleDateString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-3">{r.batch_name}</td>
                    <td className="px-5 py-3 text-[var(--text-secondary)]">{r.subject_name}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 font-mono-num text-[11px] font-medium ${
                          BADGE_STYLE[r.status] ??
                          'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                    >
                      Your attendance records will appear here after your teachers save batch
                      rosters.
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
