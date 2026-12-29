import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb } from '@/lib/db/d1';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results } = await db
    .prepare(
      `SELECT a.id, a.action, a.entity_type, a.entity_id, a.old_values, a.new_values, a.created_at,
              p.username AS actor_username, p.full_name AS actor_name
       FROM audit_logs a
       LEFT JOIN profiles p ON p.id = a.actor_id
       ORDER BY a.created_at DESC
       LIMIT 100`,
    )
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
