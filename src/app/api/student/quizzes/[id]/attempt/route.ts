import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const actionSchema = z.object({
  action: z.enum(['START', 'SAVE', 'SUBMIT']),
  attempt_id: z.string().optional(),
  question_id: z.string().optional(),
  selected_option_id: z.string().optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  const { id: quizId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid quiz action.' }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const quiz = await db.prepare('SELECT * FROM quizzes WHERE id = ?').bind(quizId).first<{
    id: string;
    status: string;
    duration_minutes: number;
    opens_at: string;
    closes_at: string;
    negative_marks: number;
    reveal_policy: string;
  }>();

  if (!quiz || quiz.status !== 'PUBLISHED') {
    return NextResponse.json({ ok: false, error: 'Quiz is unavailable.' }, { status: 404 });
  }

  if (parsed.data.action === 'START') {
    const now = Date.now();
    if (now < new Date(quiz.opens_at).getTime()) {
      return NextResponse.json({ ok: false, error: 'Quiz has not opened yet.' }, { status: 400 });
    }
    if (now > new Date(quiz.closes_at).getTime()) {
      return NextResponse.json({ ok: false, error: 'Quiz deadline has passed.' }, { status: 400 });
    }

    let attempt = await db
      .prepare(
        `SELECT * FROM quiz_attempts
         WHERE quiz_id = ? AND student_id = ?
         ORDER BY attempt_no DESC LIMIT 1`,
      )
      .bind(quizId, guard.session.userId)
      .first<{ id: string; expires_at: string; submitted_at: string | null }>();

    if (!attempt) {
      const expiresMs = Math.min(
        now + quiz.duration_minutes * 60_000,
        new Date(quiz.closes_at).getTime(),
      );
      const attemptId = newId();
      const expiresAt = new Date(expiresMs).toISOString();
      await db
        .prepare(
          'INSERT INTO quiz_attempts (id, quiz_id, student_id, attempt_no, expires_at) VALUES (?, ?, ?, 1, ?)',
        )
        .bind(attemptId, quizId, guard.session.userId, expiresAt)
        .run();
      attempt = await db
        .prepare('SELECT * FROM quiz_attempts WHERE id = ?')
        .bind(attemptId)
        .first<{ id: string; expires_at: string; submitted_at: string | null }>();
    }

    if (!attempt) {
      return NextResponse.json({ ok: false, error: 'Could not start attempt.' }, { status: 500 });
    }
    if (attempt.submitted_at) {
      return NextResponse.json(
        { ok: false, error: 'You have already submitted this quiz.', attempt },
        { status: 409 },
      );
    }

    // NEVER select `is_correct` when serving to student clients
    const [qRes, optRes, savedRes] = await Promise.all([
      db
        .prepare(
          'SELECT id, prompt, marks, position FROM quiz_questions WHERE quiz_id = ? ORDER BY position',
        )
        .bind(quizId)
        .all<{ id: string; prompt: string; marks: number; position: number }>(),
      db
        .prepare(
          `SELECT o.id, o.question_id, o.label, o.position
           FROM quiz_options o
           JOIN quiz_questions q ON q.id = o.question_id
           WHERE q.quiz_id = ?
           ORDER BY o.position`,
        )
        .bind(quizId)
        .all<{ id: string; question_id: string; label: string; position: number }>(),
      db
        .prepare('SELECT question_id, selected_option_id FROM quiz_responses WHERE attempt_id = ?')
        .bind(attempt.id)
        .all(),
    ]);

    const optMap = new Map<string, Array<{ id: string; label: string; position: number }>>();
    for (const o of optRes.results ?? []) {
      const arr = optMap.get(o.question_id) ?? [];
      arr.push({ id: o.id, label: o.label, position: o.position });
      optMap.set(o.question_id, arr);
    }

    const questions = (qRes.results ?? []).map((q) => ({
      ...q,
      quiz_options: optMap.get(q.id) ?? [],
    }));

    return NextResponse.json({
      ok: true,
      attempt,
      questions,
      savedResponses: savedRes.results ?? [],
    });
  }

  if (!parsed.data.attempt_id) {
    return NextResponse.json({ ok: false, error: 'Missing attempt_id.' }, { status: 400 });
  }

  const attempt = await db
    .prepare('SELECT * FROM quiz_attempts WHERE id = ? AND student_id = ?')
    .bind(parsed.data.attempt_id, guard.session.userId)
    .first<{ id: string; expires_at: string; submitted_at: string | null }>();

  if (!attempt) {
    return NextResponse.json({ ok: false, error: 'Attempt not found.' }, { status: 404 });
  }
  if (attempt.submitted_at) {
    return NextResponse.json({ ok: false, error: 'Attempt already submitted.' }, { status: 409 });
  }

  if (parsed.data.action === 'SAVE') {
    if (Date.now() > new Date(attempt.expires_at).getTime()) {
      return NextResponse.json({ ok: false, error: 'Time has expired.' }, { status: 400 });
    }
    if (!parsed.data.question_id || !parsed.data.selected_option_id) {
      return NextResponse.json(
        { ok: false, error: 'Missing question or option.' },
        { status: 400 },
      );
    }
    await db
      .prepare(
        `INSERT INTO quiz_responses (attempt_id, question_id, selected_option_id, saved_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(attempt_id, question_id) DO UPDATE SET
           selected_option_id = excluded.selected_option_id,
           saved_at = excluded.saved_at`,
      )
      .bind(attempt.id, parsed.data.question_id, parsed.data.selected_option_id, nowIso())
      .run();
    return NextResponse.json({ ok: true });
  }

  // SUBMIT — auto-evaluate server-side
  const [qRes, optRes, respRes] = await Promise.all([
    db
      .prepare('SELECT id, marks FROM quiz_questions WHERE quiz_id = ?')
      .bind(quizId)
      .all<{ id: string; marks: number }>(),
    db
      .prepare(
        `SELECT o.id, o.question_id, o.is_correct
         FROM quiz_options o
         JOIN quiz_questions q ON q.id = o.question_id
         WHERE q.quiz_id = ?`,
      )
      .bind(quizId)
      .all<{ id: string; question_id: string; is_correct: number }>(),
    db
      .prepare('SELECT question_id, selected_option_id FROM quiz_responses WHERE attempt_id = ?')
      .bind(attempt.id)
      .all<{ question_id: string; selected_option_id: string }>(),
  ]);

  const respMap = new Map(
    (respRes.results ?? []).map((r) => [r.question_id, r.selected_option_id]),
  );
  const correctByQ = new Map<string, Set<string>>();
  for (const o of optRes.results ?? []) {
    if (o.is_correct) {
      const set = correctByQ.get(o.question_id) ?? new Set<string>();
      set.add(o.id);
      correctByQ.set(o.question_id, set);
    }
  }

  let maxScore = 0;
  let score = 0;
  const neg = Number(quiz.negative_marks ?? 0);

  for (const q of qRes.results ?? []) {
    const qMarks = Number(q.marks);
    maxScore += qMarks;
    const chosen = respMap.get(q.id);
    if (!chosen) continue;
    if (correctByQ.get(q.id)?.has(chosen)) {
      score += qMarks;
    } else if (neg > 0) {
      score = Math.max(0, score - neg);
    }
  }

  await db
    .prepare('UPDATE quiz_attempts SET submitted_at = ?, score = ?, max_score = ? WHERE id = ?')
    .bind(nowIso(), score, maxScore, attempt.id)
    .run();

  const finalized = await db
    .prepare('SELECT * FROM quiz_attempts WHERE id = ?')
    .bind(attempt.id)
    .first();

  return NextResponse.json({
    ok: true,
    attempt: finalized,
    revealPolicy: quiz.reveal_policy,
  });
}
