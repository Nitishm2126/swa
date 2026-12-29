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

  const [batchesRes, subjectsRes, studentsRes] = await Promise.all([
    db
      .prepare(
        'SELECT id, code, name, grade FROM batches WHERE is_archived = 0 ORDER BY grade, name',
      )
      .all(),
    db.prepare('SELECT id, code, name FROM subjects WHERE is_active = 1 ORDER BY name').all(),
    db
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
      }>(),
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
  });
}
