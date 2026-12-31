import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessStudent } from '@/lib/auth/staff-scope';
import { getDb, nowIso } from '@/lib/db/d1';
import {
  getPrivateObject,
  isMaterialsStorageConfigured,
  putPrivateObject,
} from '@/lib/storage/materials-storage';

const PROOF_BUCKET = 'school-mark-proofs';
const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB

function detectProofType(bytes: Uint8Array): { ext: string; mime: string } | null {
  // PDF: %PDF-
  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  // PNG: 89 50 4E 47
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  return null;
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  if (!isMaterialsStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Proof storage is not configured yet.' },
      { status: 503 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { id: markId } = await context.params;
  const mark = await db
    .prepare(
      "SELECT id, student_id, verification_status FROM student_marks WHERE id = ? AND student_id = ? AND origin = 'SCHOOL'",
    )
    .bind(markId, guard.session.userId)
    .first<{ id: string; student_id: string; verification_status: string }>();
  if (!mark) {
    return NextResponse.json(
      { ok: false, error: 'School mark record not found.' },
      { status: 404 },
    );
  }
  if (mark.verification_status === 'APPROVED') {
    return NextResponse.json(
      { ok: false, error: 'Verified school marks are locked and proofs cannot be overwritten.' },
      { status: 403 },
    );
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
    return NextResponse.json({ ok: false, error: 'Missing proof file.' }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_PROOF_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'File must be between 1 byte and 5 MB.' },
      { status: 400 },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectProofType(bytes);
  if (!detected) {
    return NextResponse.json(
      { ok: false, error: 'Only valid PDF, PNG, or JPEG report-card proofs are allowed.' },
      { status: 400 },
    );
  }

  const objectKey = `${guard.session.userId}/${markId}-${Date.now()}.${detected.ext}`;
  try {
    await putPrivateObject(PROOF_BUCKET, objectKey, bytes, detected.mime);
  } catch (err) {
    console.error('Proof upload failed:', err);
    return NextResponse.json({ ok: false, error: 'Could not upload proof file.' }, { status: 502 });
  }

  await db
    .prepare('UPDATE student_marks SET proof_storage_key = ?, updated_at = ? WHERE id = ?')
    .bind(objectKey, nowIso(), markId)
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPLOAD_SCHOOL_MARK_PROOF',
    entityType: 'student_marks',
    entityId: markId,
    newValues: { proof_storage_key: objectKey, mime: detected.mime },
  });

  return NextResponse.json({ ok: true, proofKey: objectKey });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STUDENT', 'STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  if (!isMaterialsStorageConfigured()) {
    return NextResponse.json({ ok: false, error: 'Proof storage unavailable.' }, { status: 503 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { id: markId } = await context.params;
  const mark = await db
    .prepare('SELECT id, student_id, proof_storage_key FROM student_marks WHERE id = ?')
    .bind(markId)
    .first<{ id: string; student_id: string; proof_storage_key: string | null }>();

  if (!mark || !mark.proof_storage_key) {
    return NextResponse.json({ ok: false, error: 'No proof uploaded.' }, { status: 404 });
  }

  if (guard.session.profile.role === 'STUDENT' && mark.student_id !== guard.session.userId) {
    return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
  }
  if (guard.session.profile.role === 'STAFF') {
    const ok = await canAccessStudent(db, guard.session.userId, 'STAFF', mark.student_id);
    if (!ok) {
      return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
    }
  }

  const data = await getPrivateObject(PROOF_BUCKET, mark.proof_storage_key);
  if (!data) {
    return NextResponse.json({ ok: false, error: 'Proof file missing.' }, { status: 404 });
  }

  const ext = mark.proof_storage_key.split('.').pop()?.toLowerCase();
  const contentType =
    ext === 'png'
      ? 'image/png'
      : ext === 'jpg' || ext === 'jpeg'
        ? 'image/jpeg'
        : 'application/pdf';

  return new NextResponse(data, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': 'inline',
      'Cache-Control': 'no-store, private',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
