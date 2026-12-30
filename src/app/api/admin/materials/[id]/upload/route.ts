import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, nowIso } from '@/lib/db/d1';
import { isMaterialsStorageConfigured, putMaterialPdf } from '@/lib/storage/materials-storage';

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

/**
 * Admin-only PDF upload into private study material storage
 * (Cloudflare R2 when bound, otherwise private Supabase Storage bucket).
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  if (!isMaterialsStorageConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Protected study file storage is not configured yet.',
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
    .prepare('SELECT id, slug FROM materials WHERE id = ?')
    .bind(materialId)
    .first<{ id: string; slug: string }>();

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
  try {
    await putMaterialPdf(objectKey, buffer);
  } catch (err) {
    console.error('Material PDF upload failed:', err);
    return NextResponse.json(
      { ok: false, error: 'Could not save the PDF file. Please try again.' },
      { status: 502 },
    );
  }

  await db
    .prepare('UPDATE materials SET storage_object_key = ?, updated_at = ? WHERE id = ?')
    .bind(objectKey, nowIso(), materialId)
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPLOAD_MATERIAL_PDF',
    entityType: 'materials',
    entityId: materialId,
    newValues: { storage_object_key: objectKey, size_bytes: file.size },
  });

  return NextResponse.json({ ok: true, storageObjectKey: objectKey });
}
