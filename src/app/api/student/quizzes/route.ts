import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb } from '@/lib/db/d1';

export async function GET() {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const [quizzesRes, attemptsRes] = await Promise.all([
    db
      .prepare(
        `SELECT DISTINCT q.id, q.title, q.instructions, q.duration_minutes, q.opens_at,
                q.closes_at, q.reveal_policy, s.name AS subject_name
         FROM quizzes q
         JOIN quiz_assignments qa ON qa.quiz_id = q.id
         JOIN batch_enrollments be ON be.batch_id = qa.batch_id
         JOIN subjects s ON s.id = q.subject_id
         WHERE be.student_id = ? AND be.left_at IS NULL AND q.status = 'PUBLISHED'
         ORDER BY q.closes_at ASC`,
      )
      .bind(guard.session.userId)
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT id, quiz_id, attempt_no, started_at, expires_at, submitted_at, score, max_score
         FROM quiz_attempts
         WHERE student_id = ?`,
      )
      .bind(guard.session.userId)
      .all(),
  ]);

  const quizzes = (quizzesRes.results ?? []).map((r) => ({
    ...r,
    subjects: { name: r.subject_name },
  }));

  return NextResponse.json({
    ok: true,
    quizzes,
    attempts: attemptsRes.results ?? [],
  });
}
