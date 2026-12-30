import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb } from '@/lib/db/d1';

export async function GET() {
  const guard = await requireApiRole(['ADMIN', 'STAFF']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const isAdmin = guard.session.profile.role === 'ADMIN';

  const [batchesRes, subjectsRes, studentsRes, staffRes] = await Promise.all([
    isAdmin
      ? db
          .prepare(
            'SELECT id, code, name, grade FROM batches WHERE is_archived = 0 ORDER BY grade, name',
          )
          .all()
      : db
          .prepare(
            `SELECT DISTINCT b.id, b.code, b.name, b.grade
             FROM batches b
             JOIN staff_assignments sa ON sa.batch_id = b.id
             WHERE b.is_archived = 0 AND sa.staff_id = ? AND sa.assigned_until IS NULL
             ORDER BY b.grade, b.name`,
          )
          .bind(guard.session.userId)
          .all(),
    db.prepare('SELECT id, code, name FROM subjects WHERE is_active = 1 ORDER BY name').all(),
    isAdmin
      ? db
          .prepare(
            `SELECT s.profile_id, s.admission_no, s.grade, p.full_name, p.username
             FROM students s
             JOIN profiles p ON p.id = s.profile_id
             ORDER BY s.admission_no`,
          )
          .all<{
            profile_id: string;
            admission_no: string;
            grade: number;
            full_name: string;
            username: string;
          }>()
      : db
          .prepare(
            `SELECT DISTINCT s.profile_id, s.admission_no, s.grade, p.full_name, p.username
             FROM students s
             JOIN profiles p ON p.id = s.profile_id
             JOIN batch_enrollments be ON be.student_id = s.profile_id AND be.left_at IS NULL
             JOIN staff_assignments sa ON sa.batch_id = be.batch_id AND sa.assigned_until IS NULL
             WHERE sa.staff_id = ?
             ORDER BY s.admission_no`,
          )
          .bind(guard.session.userId)
          .all<{
            profile_id: string;
            admission_no: string;
            grade: number;
            full_name: string;
            username: string;
          }>(),
    isAdmin
      ? db
          .prepare(
            `SELECT st.profile_id AS id, p.full_name AS name, p.username
             FROM staff st
             JOIN profiles p ON p.id = st.profile_id
             WHERE p.status = 'ACTIVE'
             ORDER BY p.full_name`,
          )
          .all()
      : Promise.resolve({ results: [] }),
  ]);

  const students = (studentsRes.results ?? []).map((s) => ({
    profile_id: s.profile_id,
    admission_no: s.admission_no,
    grade: s.grade,
    profiles: { full_name: s.full_name, username: s.username },
  }));

  return NextResponse.json({
    ok: true,
    batches: batchesRes.results ?? [],
    subjects: subjectsRes.results ?? [],
    students,
    staff: staffRes.results ?? [],
  });
}
