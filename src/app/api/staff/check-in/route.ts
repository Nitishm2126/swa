import { NextResponse } from 'next/server';
import { evaluateStaffCheckInLate } from '@/lib/attendance/late';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, getQrHmacSecret, newId, nowIso } from '@/lib/db/d1';
import { verifyRotatingQrToken } from '@/lib/security/hmac';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { qrCheckInSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const rl = await checkRateLimit(`checkin:${guard.session.userId}`, 20, 900);
  if (!rl.ok) return rl.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = qrCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid QR code.' }, { status: 400 });
  }

  const secret = getQrHmacSecret();
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'QR_HMAC_SECRET is not configured on the server.' },
      { status: 503 },
    );
  }

  const verification = await verifyRotatingQrToken(parsed.data.token, secret);
  if (!verification.ok) {
    return NextResponse.json({ ok: false, error: verification.reason }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const settings = await db
    .prepare('SELECT default_staff_cutoff_time FROM academy_settings WHERE id = 1')
    .first<{ default_staff_cutoff_time: string }>();

  const cutoff = settings?.default_staff_cutoff_time ?? '18:10';
  const lateEval = evaluateStaffCheckInLate(cutoff, new Date());

  const existing = await db
    .prepare(
      'SELECT id, checked_in_at, is_late, minutes_late FROM staff_attendance_records WHERE staff_id = ? AND check_date = ?',
    )
    .bind(guard.session.userId, lateEval.checkDateIst)
    .first<{ id: string; checked_in_at: string; is_late: number; minutes_late: number }>();

  if (existing) {
    return NextResponse.json({
      ok: true,
      alreadyCheckedIn: true,
      record: { ...existing, is_late: Boolean(existing.is_late) },
      redirectTo: '/staff/attendance',
    });
  }

  const id = newId();
  const now = nowIso();
  await db
    .prepare(
      `INSERT INTO staff_attendance_records
        (id, staff_id, check_date, checked_in_at, qr_id, source, is_late, minutes_late)
       VALUES (?, ?, ?, ?, ?, 'QR', ?, ?)`,
    )
    .bind(
      id,
      guard.session.userId,
      lateEval.checkDateIst,
      now,
      verification.qrId,
      lateEval.isLate ? 1 : 0,
      lateEval.minutesLate,
    )
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'STAFF_QR_CHECK_IN',
    entityType: 'staff_attendance_records',
    entityId: id,
    newValues: {
      check_date: lateEval.checkDateIst,
      is_late: lateEval.isLate,
      minutes_late: lateEval.minutesLate,
    },
  });

  return NextResponse.json({
    ok: true,
    alreadyCheckedIn: false,
    isLate: lateEval.isLate,
    minutesLate: lateEval.minutesLate,
    cutoffTime: cutoff,
    redirectTo: '/staff/attendance',
  });
}
