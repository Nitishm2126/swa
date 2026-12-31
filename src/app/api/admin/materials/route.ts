import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const createMaterialSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,80}$/),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1000).optional(),
  grade: z.coerce.number().int().min(7).max(12).optional(),
  board_code: z.enum(['MATRIC', 'CBSE']).optional(),
  subject_id: z.string().optional(),
  category_id: z.string().optional(),
  is_free: z.boolean().default(false),
  price_rupees: z.coerce.number().min(0).default(0),
  default_access_days: z.coerce.number().int().min(1).max(730).default(90),
  is_published: z.boolean().default(false),
});

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results } = await db
    .prepare(
      `SELECT m.*, b.code AS board_code, s.name AS subject_name, c.name AS category_name
       FROM materials m
       LEFT JOIN boards b ON b.id = m.board_id
       LEFT JOIN subjects s ON s.id = m.subject_id
       LEFT JOIN material_categories c ON c.id = m.category_id
       ORDER BY m.created_at DESC`,
    )
    .all<Record<string, unknown>>();

  const materials = (results ?? []).map((r) => ({
    ...r,
    is_free: Boolean(r.is_free),
    is_published: Boolean(r.is_published),
    is_archived: Boolean(r.is_archived),
    boards: r.board_code ? { code: r.board_code } : null,
    subjects: r.subject_name ? { name: r.subject_name } : null,
    material_categories: r.category_name ? { name: r.category_name } : null,
  }));

  return NextResponse.json({ ok: true, materials });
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

  const parsed = createMaterialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid material fields.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  let boardId: string | null = null;
  if (parsed.data.board_code) {
    const board = await db
      .prepare('SELECT id FROM boards WHERE code = ?')
      .bind(parsed.data.board_code)
      .first<{ id: string }>();
    boardId = board?.id ?? null;
  }

  const id = newId();
  const pricePaise = parsed.data.is_free ? 0 : Math.round(parsed.data.price_rupees * 100);
  try {
    await db
      .prepare(
        `INSERT INTO materials
          (id, slug, title, description, grade, board_id, subject_id, category_id,
           is_free, price_paise, default_access_days, is_published, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        parsed.data.slug,
        parsed.data.title,
        parsed.data.description ?? null,
        parsed.data.grade ?? null,
        boardId,
        parsed.data.subject_id || null,
        parsed.data.category_id || null,
        parsed.data.is_free ? 1 : 0,
        pricePaise,
        parsed.data.default_access_days,
        parsed.data.is_published ? 1 : 0,
        guard.session.userId,
      )
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const created = await db.prepare('SELECT * FROM materials WHERE id = ?').bind(id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_MATERIAL',
    entityType: 'materials',
    entityId: id,
    newValues: { slug: parsed.data.slug, price_paise: pricePaise },
  });

  return NextResponse.json({ ok: true, material: created }, { status: 201 });
}

const patchMaterialSchema = z.object({
  id: z.string().min(1),
  is_published: z.boolean().optional(),
  is_archived: z.boolean().optional(),
  default_access_days: z.coerce.number().int().min(1).max(730).optional(),
});

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = patchMaterialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid material update.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const existing = await db
    .prepare(
      'SELECT id, is_published, is_archived, default_access_days FROM materials WHERE id = ?',
    )
    .bind(parsed.data.id)
    .first<{
      id: string;
      is_published: number;
      is_archived: number;
      default_access_days: number;
    }>();

  if (!existing) {
    return NextResponse.json({ ok: false, error: 'Material not found.' }, { status: 404 });
  }

  const nextPublished =
    parsed.data.is_published !== undefined
      ? parsed.data.is_published
        ? 1
        : 0
      : existing.is_published;
  const nextArchived =
    parsed.data.is_archived !== undefined
      ? parsed.data.is_archived
        ? 1
        : 0
      : existing.is_archived;
  const nextDays = parsed.data.default_access_days ?? existing.default_access_days;

  await db
    .prepare(
      'UPDATE materials SET is_published = ?, is_archived = ?, default_access_days = ?, updated_at = ? WHERE id = ?',
    )
    .bind(nextPublished, nextArchived, nextDays, nowIso(), existing.id)
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPDATE_MATERIAL',
    entityType: 'materials',
    entityId: existing.id,
    newValues: {
      is_published: Boolean(nextPublished),
      is_archived: Boolean(nextArchived),
      default_access_days: nextDays,
    },
  });

  return NextResponse.json({ ok: true });
}
