import { Phone, Users } from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface ScopedStudentRow {
  profile_id: string;
  admission_no: string;
  grade: number;
  parent_name: string;
  parent_phone: string;
  school_name: string | null;
  full_name: string;
  username: string;
  student_phone: string | null;
  board_code: string;
  batch_name: string | null;
}

export default async function StaffStudentsPage() {
  const { userId, profile } = await requireRole(['STAFF', 'ADMIN']);
  const db = getDb();

  let students: ScopedStudentRow[] = [];
  if (db) {
    const stmt =
      profile.role === 'ADMIN'
        ? db.prepare(
            `SELECT s.profile_id, s.admission_no, s.grade, s.parent_name, s.parent_phone, s.school_name,
                    p.full_name, p.username, p.phone AS student_phone,
                    b.code AS board_code, bt.name AS batch_name
             FROM students s
             JOIN profiles p ON p.id = s.profile_id
             JOIN boards b ON b.id = s.board_id
             LEFT JOIN batch_enrollments be ON be.student_id = s.profile_id AND be.left_at IS NULL
             LEFT JOIN batches bt ON bt.id = be.batch_id
             WHERE p.status = 'ACTIVE'
             ORDER BY s.grade, p.full_name`,
          )
        : db
            .prepare(
              `SELECT DISTINCT s.profile_id, s.admission_no, s.grade, s.parent_name, s.parent_phone, s.school_name,
                      p.full_name, p.username, p.phone AS student_phone,
                      b.code AS board_code, bt.name AS batch_name
               FROM students s
               JOIN profiles p ON p.id = s.profile_id
               JOIN boards b ON b.id = s.board_id
               JOIN batch_enrollments be ON be.student_id = s.profile_id AND be.left_at IS NULL
               JOIN batches bt ON bt.id = be.batch_id
               JOIN staff_assignments sa ON sa.batch_id = be.batch_id AND sa.assigned_until IS NULL
               WHERE sa.staff_id = ? AND p.status = 'ACTIVE'
               ORDER BY bt.name, p.full_name`,
            )
            .bind(userId);
    const { results } = await stmt.all<ScopedStudentRow>();
    students = results ?? [];
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Assigned Students"
      subtitle="Read-only directory for your assigned batches only, including student & parent follow-up numbers."
      navItems={STAFF_NAV}
    >
      <section className="surface-card overflow-hidden rounded-[12px]">
        <div className="border-b border-[var(--border-rule)] px-4 py-3 sm:px-6 sm:py-4">
          <h2 className="text-[15px] font-semibold sm:text-[16px]">
            Enrolled Students ({students.length})
          </h2>
        </div>

        {students.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No students in your assigned batches"
              description="Students enrolled in batches assigned to you appear here with guardian follow-up contacts."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Admission No</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Batch / Board</th>
                  <th className="px-5 py-3">Parent / Guardian</th>
                  <th className="px-5 py-3">Contacts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {students.map((st) => (
                  <tr
                    key={`${st.profile_id}-${st.batch_name ?? ''}`}
                    className="hover:bg-[var(--bg-subtle)]/30"
                  >
                    <td className="px-5 py-3.5 font-mono-num text-xs font-semibold">
                      {st.admission_no}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-[var(--text-primary)]">{st.full_name}</div>
                      <div className="font-mono-num text-xs text-[var(--text-muted)]">
                        @{st.username}
                        {st.school_name ? ` · ${st.school_name}` : ''}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-xs font-semibold">{st.batch_name ?? 'Unassigned'}</div>
                      <Badge tone="gold" mono className="mt-1">
                        {st.grade}th {st.board_code}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-[var(--text-primary)]">
                      {st.parent_name}
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs">
                      <div className="flex flex-col gap-1">
                        <a
                          href={`tel:${st.parent_phone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                        >
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          Parent: {st.parent_phone}
                        </a>
                        {st.student_phone && (
                          <span className="text-[var(--text-muted)]">
                            Student: {st.student_phone}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PortalShell>
  );
}
