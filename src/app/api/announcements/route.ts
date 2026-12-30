import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessBatch, getAssignedBatchIds } from '@/lib/auth/staff-scope';
import { getDb, newId } from '@/lib/db/d1';
import { z } from 'zod';

const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(5).max(2000),
  audience_role: z.enum(['ADMIN', 'STAFF', 'STUDENT', 'BUYER']).nullable().optional(),
  batch_id: z.string().min(1).nullable().optional(),
});

const readSchema = z.object({
  announcement_id: z.string().min(1),
});

export async function GET() {
  const guard = await requireApiRole(['ADMIN', 'STAFF', 'STUDENT', 'BUYER']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const role = guard.session.profile.role;
  const userId = guard.session.userId;

  let results: Array<Record<string, unknown>> = [];
  if (role === 'ADMIN') {
    const res = await db
      .prepare(
        `SELECT a.*, b.name AS batch_name, p.full_name AS author_name,
                CASE WHEN ar.profile_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
         FROM announcements a
         LEFT JOIN batches b ON b.id = a.batch_id
         JOIN profiles p ON p.id = a.published_by
         LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.profile_id = ?
         ORDER BY a.published_at DESC
         LIMIT 50`,
      )
      .bind(userId)
      .all<Record<string, unknown>>();
    results = res.results ?? [];
  } else if (role === 'STAFF') {
    const batchIds = await getAssignedBatchIds(db, userId);
    const placeholders = batchIds.length ? batchIds.map(() => '?').join(',') : "''";
    const sql = `SELECT a.*, b.name AS batch_name, p.full_name AS author_name,
                        CASE WHEN ar.profile_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
                 FROM announcements a
                 LEFT JOIN batches b ON b.id = a.batch_id
                 JOIN profiles p ON p.id = a.published_by
                 LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.profile_id = ?
                 WHERE (a.audience_role IS NULL OR a.audience_role = 'STAFF')
                   AND (a.batch_id IS NULL OR a.batch_id IN (${placeholders}))
                 ORDER BY a.published_at DESC
                 LIMIT 50`;
    const res = await db
      .prepare(sql)
      .bind(userId, ...batchIds)
      .all<Record<string, unknown>>();
    results = res.results ?? [];
  } else {
    const res = await db
      .prepare(
        `SELECT a.*, b.name AS batch_name, p.full_name AS author_name,
                CASE WHEN ar.profile_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
         FROM announcements a
         LEFT JOIN batches b ON b.id = a.batch_id
         JOIN profiles p ON p.id = a.published_by
         LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.profile_id = ?
         WHERE (a.audience_role IS NULL OR a.audience_role = ?)
           AND (a.batch_id IS NULL OR a.batch_id IN (
             SELECT batch_id FROM batch_enrollments WHERE student_id = ? AND left_at IS NULL
           ))
         ORDER BY a.published_at DESC
         LIMIT 50`,
      )
      .bind(userId, role, userId)
      .all<Record<string, unknown>>();
    results = res.results ?? [];
  }

  return NextResponse.json({
    ok: true,
    announcements: results.map((r) => ({ ...r, is_read: Boolean(r.is_read) })),
  });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN', 'STAFF']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid announcement.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  if (guard.session.profile.role === 'STAFF') {
    if (!parsed.data.batch_id) {
      return NextResponse.json(
        { ok: false, error: 'Staff announcements must target an assigned batch.' },
        { status: 403 },
      );
    }
    const allowed = await canAccessBatch(db, guard.session.userId, 'STAFF', parsed.data.batch_id);
    if (!allowed) {
      return NextResponse.json({ ok: false, error: 'Batch not assigned to you.' }, { status: 403 });
    }
  }

  const id = newId();
  await db
    .prepare(
      `INSERT INTO announcements (id, title, body, audience_role, batch_id, published_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      parsed.data.title,
      parsed.data.body,
      guard.session.profile.role === 'STAFF' ? 'STUDENT' : (parsed.data.audience_role ?? null),
      parsed.data.batch_id ?? null,
      guard.session.userId,
    )
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_ANNOUNCEMENT',
    entityType: 'announcements',
    entityId: id,
    newValues: { title: parsed.data.title, batch_id: parsed.data.batch_id ?? null },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN', 'STAFF', 'STUDENT', 'BUYER']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = readSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Missing announcement_id.' }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  await db
    .prepare('INSERT OR IGNORE INTO announcement_reads (announcement_id, profile_id) VALUES (?, ?)')
    .bind(parsed.data.announcement_id, guard.session.userId)
    .run();

  return NextResponse.json({ ok: true });
}
