import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, getQrHmacSecret } from '@/lib/db/d1';
import { issueRotatingQrToken } from '@/lib/security/hmac';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const secret = getQrHmacSecret();
  if (!secret) {
    return NextResponse.json(
      {
        ok: false,
        error: 'QR_HMAC_SECRET is not configured. Add it as a Worker secret.',
      },
      { status: 503 },
    );
  }

  const db = getDb();
  let qrId = 'qr-desk-main';
  let label = 'Main Academy Desk';
  let rotationSeconds = 15;

  if (db) {
    const desk = await db
      .prepare(
        'SELECT id, label, rotation_seconds FROM staff_attendance_qr WHERE is_active = 1 LIMIT 1',
      )
      .first<{ id: string; label: string; rotation_seconds: number }>();
    if (desk) {
      qrId = desk.id;
      label = desk.label;
      rotationSeconds = desk.rotation_seconds;
    }
  }

  const { token, expiresAt } = await issueRotatingQrToken(qrId, secret, 30);

  return NextResponse.json({
    ok: true,
    qrId,
    label,
    rotationSeconds,
    token,
    expiresAt,
  });
}
