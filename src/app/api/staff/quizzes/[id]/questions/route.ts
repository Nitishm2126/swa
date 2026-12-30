import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId } from '@/lib/db/d1';
import { z } from 'zod';

const addQuestionSchema = z.object({
  prompt: z.string().trim().min(3).max(800),
  marks: z.coerce.number().positive().max(100).default(1),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(300),
        is_correct: z.boolean(),
      }),
    )
    .min(2)
    .max(6)
    .refine((opts) => opts.some((o) => o.is_correct), {
      message: 'Mark at least one option as correct.',
    }),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: quizId } = await context.params;
  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const quiz = await db
    .prepare('SELECT id, created_by FROM quizzes WHERE id = ?')
    .bind(quizId)
    .first<{ id: string; created_by: string }>();
  if (!quiz) {
    return NextResponse.json({ ok: false, error: 'Quiz not found.' }, { status: 404 });
  }
  if (guard.session.profile.role !== 'ADMIN' && quiz.created_by !== guard.session.userId) {
    return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
  }

  const [qRes, optRes] = await Promise.all([
    db
      .prepare(
        'SELECT id, prompt, marks, position FROM quiz_questions WHERE quiz_id = ? ORDER BY position',
      )
      .bind(quizId)
      .all<{ id: string; prompt: string; marks: number; position: number }>(),
    db
      .prepare(
        `SELECT o.id, o.question_id, o.label, o.is_correct, o.position
         FROM quiz_options o
         JOIN quiz_questions q ON q.id = o.question_id
         WHERE q.quiz_id = ?
         ORDER BY o.position`,
      )
      .bind(quizId)
      .all<{
        id: string;
        question_id: string;
        label: string;
        is_correct: number;
        position: number;
      }>(),
  ]);

  const optMap = new Map<
    string,
    Array<{ id: string; label: string; is_correct: boolean; position: number }>
  >();
  for (const o of optRes.results ?? []) {
    const arr = optMap.get(o.question_id) ?? [];
    arr.push({ id: o.id, label: o.label, is_correct: Boolean(o.is_correct), position: o.position });
    optMap.set(o.question_id, arr);
  }

  const questions = (qRes.results ?? []).map((q) => ({
    ...q,
    quiz_options: optMap.get(q.id) ?? [],
  }));

  return NextResponse.json({ ok: true, questions });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: quizId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = addQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid question.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const quiz = await db
    .prepare('SELECT id, created_by FROM quizzes WHERE id = ?')
    .bind(quizId)
    .first<{ id: string; created_by: string }>();
  if (!quiz) {
    return NextResponse.json({ ok: false, error: 'Quiz not found.' }, { status: 404 });
  }
  if (guard.session.profile.role !== 'ADMIN' && quiz.created_by !== guard.session.userId) {
    return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
  }

  const countRow = await db
    .prepare('SELECT COUNT(*) AS cnt FROM quiz_questions WHERE quiz_id = ?')
    .bind(quizId)
    .first<{ cnt: number }>();

  const questionId = newId();
  const statements = [
    db
      .prepare(
        'INSERT INTO quiz_questions (id, quiz_id, prompt, marks, position) VALUES (?, ?, ?, ?, ?)',
      )
      .bind(questionId, quizId, parsed.data.prompt, parsed.data.marks, (countRow?.cnt ?? 0) + 1),
    ...parsed.data.options.map((o, idx) =>
      db
        .prepare(
          'INSERT INTO quiz_options (id, question_id, label, is_correct, position) VALUES (?, ?, ?, ?, ?)',
        )
        .bind(newId(), questionId, o.label, o.is_correct ? 1 : 0, idx + 1),
    ),
  ];

  await db.batch(statements);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'ADD_QUIZ_QUESTION',
    entityType: 'quizzes',
    entityId: quizId,
    newValues: { question_id: questionId, marks: parsed.data.marks },
  });

  return NextResponse.json({ ok: true, questionId }, { status: 201 });
}
