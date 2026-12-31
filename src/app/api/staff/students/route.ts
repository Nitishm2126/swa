import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb } from '@/lib/db/d1';

/**
 * PRD STF-08: Scoped read-only student directory for STAFF (assigned batches ONLY,
 * including student phone and parent/guardian phone for follow-up).
 * ADMIN receives all active students.
 */
export async function GET() {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const isAdmin = guard.session.profile.role === 'ADMIN';
  const stmt = isAdmin
    ? db.prepare(
        `SELECT s.profile_id, s.admission_no, s.grade, s.parent_name, s.parent_phone, s.school_name,
                p.full_name, p.username, p.phone AS student_phone, p.status,
                b.code AS board_code, bt.name AS batch_name, bt.code AS batch_code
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
                  p.full_name, p.username, p.phone AS student_phone, p.status,
                  b.code AS board_code, bt.name AS batch_name, bt.code AS batch_code
           FROM students s
           JOIN profiles p ON p.id = s.profile_id
           JOIN boards b ON b.id = s.board_id
           JOIN batch_enrollments be ON be.student_id = s.profile_id AND be.left_at IS NULL
           JOIN batches bt ON bt.id = be.batch_id
           JOIN staff_assignments sa ON sa.batch_id = be.batch_id AND sa.assigned_until IS NULL
           WHERE sa.staff_id = ? AND p.status = 'ACTIVE'
           ORDER BY bt.name, p.full_name`,
        )
        .bind(guard.session.userId);

  const { results } = await stmt.all();

  return NextResponse.json({ ok: true, students: results ?? [] });
}
