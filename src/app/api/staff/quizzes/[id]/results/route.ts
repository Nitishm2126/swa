import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getAssignedBatchIds } from '@/lib/auth/staff-scope';
import { getDb } from '@/lib/db/d1';

/**
 * Returns student submissions and per-question accuracy % for a quiz.
 * Scoped strictly to assigned batches for STAFF; full visibility for ADMIN.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { id: quizId } = await context.params;
  const quiz = await db
    .prepare('SELECT id, title, status FROM quizzes WHERE id = ?')
    .bind(quizId)
    .first<{ id: string; title: string; status: string }>();
  if (!quiz) {
    return NextResponse.json({ ok: false, error: 'Quiz not found.' }, { status: 404 });
  }

  if (guard.session.profile.role === 'STAFF') {
    const batchIds = await getAssignedBatchIds(db, guard.session.userId);
    if (batchIds.length === 0) {
      return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
    }
    const ph = batchIds.map(() => '?').join(',');
    const allowed = await db
      .prepare(`SELECT 1 FROM quiz_assignments WHERE quiz_id = ? AND batch_id IN (${ph}) LIMIT 1`)
      .bind(quizId, ...batchIds)
      .first();
    if (!allowed) {
      return NextResponse.json(
        { ok: false, error: 'Quiz is not in your assigned batch.' },
        { status: 403 },
      );
    }
  }

  const [attemptsRes, accuracyRes] = await Promise.all([
    db
      .prepare(
        `SELECT qa.id, qa.attempt_no, qa.started_at, qa.submitted_at, qa.score, qa.max_score,
                st.admission_no, p.full_name AS student_name, p.username
         FROM quiz_attempts qa
         JOIN students st ON st.profile_id = qa.student_id
         JOIN profiles p ON p.id = qa.student_id
         WHERE qa.quiz_id = ?
         ORDER BY COALESCE(qa.submitted_at, qa.started_at) DESC`,
      )
      .bind(quizId)
      .all<{
        id: string;
        attempt_no: number;
        started_at: string;
        submitted_at: string | null;
        score: number | null;
        max_score: number | null;
        admission_no: string;
        student_name: string;
        username: string;
      }>(),
    db
      .prepare(
        `SELECT qq.id, qq.prompt, qq.marks, qq.position,
                COUNT(qr.attempt_id) AS response_count,
                SUM(CASE WHEN qo.is_correct = 1 THEN 1 ELSE 0 END) AS correct_count
         FROM quiz_questions qq
         LEFT JOIN quiz_responses qr ON qr.question_id = qq.id
         LEFT JOIN quiz_options qo ON qo.id = qr.selected_option_id
         WHERE qq.quiz_id = ?
         GROUP BY qq.id
         ORDER BY qq.position ASC`,
      )
      .bind(quizId)
      .all<{
        id: string;
        prompt: string;
        marks: number;
        position: number;
        response_count: number;
        correct_count: number | null;
      }>(),
  ]);

  const submissions = attemptsRes.results ?? [];
  const questionStats = (accuracyRes.results ?? []).map((q) => {
    const resp = Number(q.response_count ?? 0);
    const correct = Number(q.correct_count ?? 0);
    return {
      id: q.id,
      prompt: q.prompt,
      marks: q.marks,
      position: q.position,
      response_count: resp,
      correct_count: correct,
      accuracy_pct: resp > 0 ? Math.round((correct / resp) * 100) : null,
    };
  });

  return NextResponse.json({
    ok: true,
    quiz,
    submissions,
    questionStats,
  });
}
