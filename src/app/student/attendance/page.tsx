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

const CELL_STYLE: Record<string, string> = {
  PRESENT: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)] border-[var(--status-ok)]/30',
  LATE: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border-[var(--brand-gold)]/30',
  ABSENT:
    'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)] border-[var(--brand-crimson)]/30',
  EXCUSED: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] border-[var(--brand-blue)]/30',
};

function istDateKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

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
         LIMIT 200`,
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

  // Subject-wise breakdown
  const subjectMap = new Map<string, { presentOrLate: number; total: number }>();
  for (const r of records) {
    const entry = subjectMap.get(r.subject_name) ?? { presentOrLate: 0, total: 0 };
    entry.total += 1;
    if (r.status === 'PRESENT' || r.status === 'LATE') entry.presentOrLate += 1;
    subjectMap.set(r.subject_name, entry);
  }
  const subjectBreakdown = Array.from(subjectMap.entries()).map(([subject, stat]) => ({
    subject,
    total: stat.total,
    attended: stat.presentOrLate,
    pct: Math.round((stat.presentOrLate / stat.total) * 100),
  }));

  // Current IST month calendar grid
  const todayKey = istDateKey(new Date().toISOString());
  const [yearStr, monthStr] = todayKey.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, monthIdx, 1)).getUTCDay();
  const monthLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, monthIdx, 15)));

  const dayStatus = new Map<string, string>();
  for (const r of records) {
    const key = istDateKey(r.starts_at ?? r.recorded_at);
    if (!dayStatus.has(key)) dayStatus.set(key, r.status);
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Attendance History"
      subtitle="Read-only calendar, subject-wise attendance %, and complete session log."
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

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Monthly Calendar View */}
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold">{monthLabel}</h2>
              <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
                <span className="rounded bg-[var(--status-ok-soft)] px-2 py-0.5 text-[var(--status-ok)]">
                  P
                </span>
                <span className="rounded bg-[var(--brand-gold-soft)] px-2 py-0.5 text-[var(--brand-gold)]">
                  L
                </span>
                <span className="rounded bg-[var(--brand-crimson-soft)] px-2 py-0.5 text-[var(--brand-crimson)]">
                  A
                </span>
                <span className="rounded bg-[var(--brand-blue-soft)] px-2 py-0.5 text-[var(--brand-blue)]">
                  E
                </span>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--text-muted)]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} className="h-10" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const key = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`;
                const st = dayStatus.get(key);
                return (
                  <div
                    key={key}
                    title={st ? `${key}: ${st}` : key}
                    className={`flex h-10 flex-col items-center justify-center rounded-md border font-mono-num text-xs ${
                      st
                        ? CELL_STYLE[st]
                        : 'border-[var(--border-rule)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span>{day}</span>
                    {st && <span className="text-[9px] font-bold">{st[0]}</span>}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Subject-Wise Breakdown */}
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-4 font-display text-base font-semibold">Subject-Wise Attendance</h2>
            {subjectBreakdown.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No subject-wise records logged yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {subjectBreakdown.map((item) => (
                  <li key={item.subject} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {item.subject}
                      </span>
                      <span className="font-mono-num text-[var(--text-secondary)]">
                        {item.pct}% ({item.attended}/{item.total})
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded-full bg-[var(--brand-blue)]"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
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
