import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

/**
 * Streams a private E-material PDF strictly to entitled active users (or Admin).
 * - Never returns a public or signed Supabase URL
 * - Enforces active non-expired `material_entitlements.expires_at`
 * - Logs view event in `material_views`
 * - Sets strict no-store & inline headers
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STUDENT', 'BUYER', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: materialId } = await context.params;
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: material } = await admin
    .from('materials')
    .select('id, title, storage_object_key, is_archived')
    .eq('id', materialId)
    .single();

  if (!material || material.is_archived || !material.storage_object_key) {
    return NextResponse.json({ ok: false, error: 'Material file unavailable.' }, { status: 404 });
  }

  if (guard.session.profile.role !== 'ADMIN') {
    const { data: entitlement } = await admin
      .from('material_entitlements')
      .select('id, status, expires_at')
      .eq('profile_id', guard.session.userId)
      .eq('material_id', materialId)
      .eq('status', 'ACTIVE')
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (!entitlement) {
      return NextResponse.json(
        { ok: false, error: 'Active entitlement required or access has expired.' },
        { status: 403 },
      );
    }
  }

  const { data: blob, error: dlErr } = await admin.storage
    .from('materials')
    .download(material.storage_object_key);

  if (dlErr || !blob) {
    return NextResponse.json(
      { ok: false, error: dlErr?.message || 'Could not retrieve material.' },
      { status: 500 },
    );
  }

  const url = new URL(request.url);
  const pageParam = Number(url.searchParams.get('page') ?? '1');
  const pageNumber = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  await admin.from('material_views').insert({
    material_id: materialId,
    profile_id: guard.session.userId,
    page_number: pageNumber,
  });

  const bytes = await blob.arrayBuffer();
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
