import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

/**
 * Admin-only PDF upload into the PRIVATE `materials` Supabase Storage bucket.
 * Validates MIME type, PDF magic bytes (`%PDF-`), and size limit.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: materialId } = await context.params;
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: material } = await admin
    .from('materials')
    .select('id, slug')
    .eq('id', materialId)
    .single();
  if (!material) {
    return NextResponse.json({ ok: false, error: 'Material not found.' }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Expected multipart form-data.' },
      { status: 400 },
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: 'Missing PDF file.' }, { status: 400 });
  }
  if (file.type !== 'application/pdf') {
    return NextResponse.json({ ok: false, error: 'Only PDF files are accepted.' }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_PDF_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'PDF must be between 1 byte and 25 MB.' },
      { status: 400 },
    );
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const magic = new TextDecoder().decode(buffer.slice(0, 5));
  if (magic !== '%PDF-') {
    return NextResponse.json(
      { ok: false, error: 'File header is not a valid PDF.' },
      { status: 400 },
    );
  }

  const objectKey = `pdfs/${material.slug}-${Date.now()}.pdf`;
  const { error: uploadErr } = await admin.storage
    .from('materials')
    .upload(objectKey, buffer, { contentType: 'application/pdf', upsert: false });

  if (uploadErr) {
    return NextResponse.json({ ok: false, error: uploadErr.message }, { status: 500 });
  }

  const { error: updErr } = await admin
    .from('materials')
    .update({ storage_object_key: objectKey })
    .eq('id', materialId);
  if (updErr) {
    return NextResponse.json({ ok: false, error: updErr.message }, { status: 500 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPLOAD_MATERIAL_PDF',
    entityType: 'materials',
    entityId: materialId,
    newValues: { storage_object_key: objectKey, size_bytes: file.size },
  });

  return NextResponse.json({ ok: true, storageObjectKey: objectKey });
}
