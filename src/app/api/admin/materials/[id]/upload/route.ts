import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, getMaterialsBucket, nowIso } from '@/lib/db/d1';

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

/**
 * Admin-only PDF upload into the PRIVATE Cloudflare R2 bucket (`MATERIALS_BUCKET`).
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const bucket = getMaterialsBucket();
  if (!bucket) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Cloudflare R2 (MATERIALS_BUCKET) is not enabled yet. Enable R2 in Cloudflare Dashboard and bind MATERIALS_BUCKET.',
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
  await bucket.put(objectKey, buffer, {
    httpMetadata: { contentType: 'application/pdf' },
  });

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
