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
      `SELECT mv.id, mv.page_number, mv.viewed_at,
              m.title AS material_title, p.username, p.full_name
       FROM material_views mv
       JOIN materials m ON m.id = mv.material_id
       JOIN profiles p ON p.id = mv.profile_id
       ORDER BY mv.viewed_at DESC
       LIMIT 100`,
    )
    .all();

  return NextResponse.json({ ok: true, views: results ?? [] });
}
