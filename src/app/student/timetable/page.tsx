import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface SessionRow {
  id: string;
  starts_at: string;
  ends_at: string;
  room: string | null;
  status: string;
  status_note: string | null;
  batch_name: string;
  subject_name: string;
}

const STATUS_STYLE: Record<string, string> = {
  SCHEDULED: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]',
  COMPLETED: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
  RESCHEDULED: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]',
  CANCELLED: 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]',
};

export default async function StudentTimetablePage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const db = getDb();

  let sessions: SessionRow[] = [];
  if (db) {
    const { results } = await db
      .prepare(
        `SELECT s.id, s.starts_at, s.ends_at, s.room, s.status, s.status_note,
                b.name AS batch_name, sub.name AS subject_name
         FROM sessions s
         JOIN batch_enrollments be ON be.batch_id = s.batch_id
         JOIN batches b ON b.id = s.batch_id
         JOIN subjects sub ON sub.id = s.subject_id
         WHERE be.student_id = ? AND be.left_at IS NULL
         ORDER BY s.starts_at DESC
         LIMIT 40`,
      )
      .bind(userId)
      .all<SessionRow>();
    sessions = results ?? [];
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Timetable"
      subtitle="Upcoming, rescheduled, and cancelled classes for your enrolled batch (IST)."
      navItems={STUDENT_NAV}
    >
      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Date &amp; Time (IST)</th>
                <th className="px-5 py-3">Batch / Subject</th>
                <th className="px-5 py-3">Room</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                    <div>
                      {new Date(s.starts_at).toLocaleDateString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                      })}
                    </div>
                    <div className="text-[var(--text-muted)]">
                      {new Date(s.starts_at).toLocaleTimeString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      –{' '}
                      {new Date(s.ends_at).toLocaleTimeString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="font-medium">{s.subject_name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{s.batch_name}</div>
                    {s.status_note && (
                      <div className="mt-0.5 text-xs italic text-[var(--brand-gold)]">
                        {s.status_note}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">
                    {s.room || '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-block rounded px-2 py-0.5 font-mono-num text-[11px] font-medium ${
                        STATUS_STYLE[s.status] ??
                        'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    Batch schedule entries will appear here once sessions are published by
                    administration.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PortalShell>
  );
}
