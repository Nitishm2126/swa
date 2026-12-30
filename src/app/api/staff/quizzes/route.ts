import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessBatch } from '@/lib/auth/staff-scope';
import { getDb, newId } from '@/lib/db/d1';
import { z } from 'zod';

const createQuizSchema = z.object({
  title: z.string().trim().min(2).max(160),
  instructions: z.string().trim().max(1000).optional(),
  subject_id: z.string().min(1),
  batch_id: z.string().min(1),
  duration_minutes: z.coerce.number().int().min(5).max(240),
  opens_at: z.string().min(10),
  closes_at: z.string().min(10),
  reveal_policy: z.enum(['IMMEDIATE', 'AFTER_DEADLINE', 'NEVER']).default('AFTER_DEADLINE'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
});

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
        `SELECT q.*, s.name AS subject_name
         FROM quizzes q
         JOIN subjects s ON s.id = q.subject_id
         ORDER BY q.created_at DESC`,
      )
    : db
        .prepare(
          `SELECT DISTINCT q.*, s.name AS subject_name
           FROM quizzes q
           JOIN subjects s ON s.id = q.subject_id
           LEFT JOIN quiz_assignments qa ON qa.quiz_id = q.id
           LEFT JOIN staff_assignments sa ON sa.batch_id = qa.batch_id AND sa.assigned_until IS NULL
           WHERE q.created_by = ? OR sa.staff_id = ?
           ORDER BY q.created_at DESC`,
        )
        .bind(guard.session.userId, guard.session.userId);

  const { results } = await stmt.all<Record<string, unknown>>();

  const quizzes = (results ?? []).map((r) => ({
    ...r,
    shuffle_options: Boolean(r.shuffle_options),
    subjects: { name: r.subject_name },
  }));

  return NextResponse.json({ ok: true, quizzes });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid quiz payload.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const allowed = await canAccessBatch(
    db,
    guard.session.userId,
    guard.session.profile.role,
    parsed.data.batch_id,
  );
  if (!allowed) {
    return NextResponse.json({ ok: false, error: 'Batch not assigned to you.' }, { status: 403 });
  }

  const id = newId();
  try {
    await db.batch([
      db
        .prepare(
          `INSERT INTO quizzes
            (id, title, instructions, subject_id, created_by, duration_minutes,
             opens_at, closes_at, reveal_policy, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id,
          parsed.data.title,
          parsed.data.instructions ?? null,
          parsed.data.subject_id,
          guard.session.userId,
          parsed.data.duration_minutes,
          parsed.data.opens_at,
          parsed.data.closes_at,
          parsed.data.reveal_policy,
          parsed.data.status,
        ),
      db
        .prepare('INSERT INTO quiz_assignments (quiz_id, batch_id) VALUES (?, ?)')
        .bind(id, parsed.data.batch_id),
    ]);
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const quiz = await db.prepare('SELECT * FROM quizzes WHERE id = ?').bind(id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_QUIZ',
    entityType: 'quizzes',
    entityId: id,
    newValues: { title: parsed.data.title, reveal_policy: parsed.data.reveal_policy },
  });

  return NextResponse.json({ ok: true, quiz }, { status: 201 });
}
