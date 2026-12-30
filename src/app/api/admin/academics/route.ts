import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId } from '@/lib/db/d1';
import { z } from 'zod';

const createYearSchema = z.object({
  kind: z.literal('year'),
  label: z.string().trim().min(4).max(20),
  starts_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ends_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  is_current: z.boolean().optional(),
});

const createBoardSchema = z.object({
  kind: z.literal('board'),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,16}$/),
  name: z.string().trim().min(2).max(80),
});

const createSubjectSchema = z.object({
  kind: z.literal('subject'),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,16}$/),
  name: z.string().trim().min(2).max(80),
});

const postSchema = z.discriminatedUnion('kind', [
  createYearSchema,
  createBoardSchema,
  createSubjectSchema,
]);

const patchSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('set_current_year'), id: z.string().min(1) }),
  z.object({ kind: z.literal('toggle_subject'), id: z.string().min(1), is_active: z.boolean() }),
]);

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const [years, boards, subjects] = await Promise.all([
    db.prepare('SELECT * FROM academic_years ORDER BY starts_on DESC').all(),
    db.prepare('SELECT * FROM boards ORDER BY code').all(),
    db.prepare('SELECT * FROM subjects ORDER BY name').all(),
  ]);

  return NextResponse.json({
    ok: true,
    years: years.results ?? [],
    boards: boards.results ?? [],
    subjects: subjects.results ?? [],
  });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid academic record.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const id = newId();
  try {
    if (parsed.data.kind === 'year') {
      const statements = [];
      if (parsed.data.is_current) {
        statements.push(db.prepare('UPDATE academic_years SET is_current = 0'));
      }
      statements.push(
        db
          .prepare(
            'INSERT INTO academic_years (id, label, starts_on, ends_on, is_current) VALUES (?, ?, ?, ?, ?)',
          )
          .bind(
            id,
            parsed.data.label,
            parsed.data.starts_on,
            parsed.data.ends_on,
            parsed.data.is_current ? 1 : 0,
          ),
      );
      await db.batch(statements);
    } else if (parsed.data.kind === 'board') {
      await db
        .prepare('INSERT INTO boards (id, code, name) VALUES (?, ?, ?)')
        .bind(id, parsed.data.code, parsed.data.name)
        .run();
    } else {
      await db
        .prepare('INSERT INTO subjects (id, code, name, is_active) VALUES (?, ?, ?, 1)')
        .bind(id, parsed.data.code, parsed.data.name)
        .run();
    }
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: `CREATE_${parsed.data.kind.toUpperCase()}`,
    entityType: parsed.data.kind,
    entityId: id,
    newValues: parsed.data,
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid update payload.' }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  if (parsed.data.kind === 'set_current_year') {
    await db.batch([
      db.prepare('UPDATE academic_years SET is_current = 0'),
      db.prepare('UPDATE academic_years SET is_current = 1 WHERE id = ?').bind(parsed.data.id),
    ]);
  } else {
    await db
      .prepare('UPDATE subjects SET is_active = ? WHERE id = ?')
      .bind(parsed.data.is_active ? 1 : 0, parsed.data.id)
      .run();
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: parsed.data.kind.toUpperCase(),
    entityType: 'academics',
    entityId: parsed.data.id,
    newValues: parsed.data,
  });

  return NextResponse.json({ ok: true });
}
