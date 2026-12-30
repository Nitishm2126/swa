import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb } from '@/lib/db/d1';

export async function GET(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const url = new URL(request.url);
  const action = url.searchParams.get('action')?.trim() || '';
  const entity = url.searchParams.get('entity')?.trim() || '';
  const actor = url.searchParams.get('actor')?.trim() || '';
  const from = url.searchParams.get('from')?.trim() || '';
  const to = url.searchParams.get('to')?.trim() || '';

  const where: string[] = [];
  const binds: string[] = [];
  if (action) {
    where.push('a.action LIKE ?');
    binds.push(`%${action}%`);
  }
  if (entity) {
    where.push('a.entity_type LIKE ?');
    binds.push(`%${entity}%`);
  }
  if (actor) {
    where.push('(p.username LIKE ? OR p.full_name LIKE ?)');
    binds.push(`%${actor}%`, `%${actor}%`);
  }
  if (from) {
    where.push('a.created_at >= ?');
    binds.push(`${from}T00:00:00.000Z`);
  }
  if (to) {
    where.push('a.created_at <= ?');
    binds.push(`${to}T23:59:59.999Z`);
  }

  const sql = `SELECT a.id, a.action, a.entity_type, a.entity_id, a.old_values, a.new_values, a.created_at,
                      p.username AS actor_username, p.full_name AS actor_name
               FROM audit_logs a
               LEFT JOIN profiles p ON p.id = a.actor_id
               ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
               ORDER BY a.created_at DESC
               LIMIT 200`;

  const { results } = await db
    .prepare(sql)
    .bind(...binds)
    .all<{
      id: string;
      action: string;
      entity_type: string;
      entity_id: string;
      old_values: string | null;
      new_values: string | null;
      created_at: string;
      actor_username: string | null;
      actor_name: string | null;
    }>();

  const logs = (results ?? []).map((r) => ({
    id: r.id,
    action: r.action,
    entity_type: r.entity_type,
    entity_id: r.entity_id,
    old_values: r.old_values ? JSON.parse(r.old_values) : null,
    new_values: r.new_values ? JSON.parse(r.new_values) : null,
    created_at: r.created_at,
    profiles: r.actor_username ? { username: r.actor_username, full_name: r.actor_name } : null,
  }));

  return NextResponse.json({ ok: true, logs });
}
