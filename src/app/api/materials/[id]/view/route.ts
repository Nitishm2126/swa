import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, getMaterialsBucket, newId } from '@/lib/db/d1';
import { checkRateLimit } from '@/lib/security/rate-limit';

/**
 * Streams a private E-material PDF from Cloudflare R2 strictly to entitled users (or Admin).
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STUDENT', 'BUYER', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const rl = await checkRateLimit(`mat-view:${guard.session.userId}`, 60, 900);
  if (!rl.ok) return rl.response;

  const bucket = getMaterialsBucket();
  if (!bucket) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Protected study file storage is being activated. Please try again shortly.',
      },
      { status: 503 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { id: materialId } = await context.params;
  const material = await db
    .prepare('SELECT id, title, storage_object_key, is_archived FROM materials WHERE id = ?')
    .bind(materialId)
    .first<{ id: string; title: string; storage_object_key: string | null; is_archived: number }>();

  if (!material || material.is_archived || !material.storage_object_key) {
    return NextResponse.json({ ok: false, error: 'Material file unavailable.' }, { status: 404 });
  }

  if (guard.session.profile.role !== 'ADMIN') {
    const entitlement = await db
      .prepare(
        `SELECT id FROM material_entitlements
         WHERE profile_id = ? AND material_id = ? AND status = 'ACTIVE' AND expires_at > ?`,
      )
      .bind(guard.session.userId, materialId, new Date().toISOString())
      .first();

    if (!entitlement) {
      return NextResponse.json(
        { ok: false, error: 'Active entitlement required or access has expired.' },
        { status: 403 },
      );
    }
  }

  const object = await bucket.get(material.storage_object_key);
  if (!object) {
    return NextResponse.json({ ok: false, error: 'Stored file not found.' }, { status: 404 });
  }

  const url = new URL(request.url);
  const pageParam = Number(url.searchParams.get('page') ?? '1');
  const pageNumber = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  await db
    .prepare(
      'INSERT INTO material_views (id, material_id, profile_id, page_number) VALUES (?, ?, ?, ?)',
    )
    .bind(newId(), materialId, guard.session.userId, pageNumber)
    .run();

  const bytes = await object.arrayBuffer();
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'Cache-Control': 'no-store, private, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
