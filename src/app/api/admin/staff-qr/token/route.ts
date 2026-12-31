import { NextResponse } from 'next/server';
import { getIstDateAndTime } from '@/lib/attendance/late';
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
  let cutoffTimeIst = '18:10';
  const checkDateIst = getIstDateAndTime(new Date()).dateStr;
  let todayCheckIns: Array<{
    id: string;
    checked_in_at: string;
    is_late: boolean;
    minutes_late: number;
    source: string;
    staff: { profiles: { full_name: string; username: string } | null } | null;
  }> = [];

  if (db) {
    const [desk, settings, checkInsRes] = await Promise.all([
      db
        .prepare(
          'SELECT id, label, rotation_seconds FROM staff_attendance_qr WHERE is_active = 1 LIMIT 1',
        )
        .first<{ id: string; label: string; rotation_seconds: number }>(),
      db
        .prepare('SELECT default_staff_cutoff_time FROM academy_settings WHERE id = 1')
        .first<{ default_staff_cutoff_time: string }>(),
      db
        .prepare(
          `SELECT r.id, r.checked_in_at, r.is_late, r.minutes_late, r.source,
                  p.full_name, p.username
           FROM staff_attendance_records r
           JOIN profiles p ON p.id = r.staff_id
           WHERE r.check_date = ?
           ORDER BY r.checked_in_at DESC`,
        )
        .bind(checkDateIst)
        .all<{
          id: string;
          checked_in_at: string;
          is_late: number;
          minutes_late: number;
          source: string;
          full_name: string;
          username: string;
        }>(),
    ]);

    if (desk) {
      qrId = desk.id;
      label = desk.label;
      rotationSeconds = desk.rotation_seconds;
    }
    if (settings?.default_staff_cutoff_time) {
      cutoffTimeIst = settings.default_staff_cutoff_time;
    }
    todayCheckIns = (checkInsRes.results ?? []).map((row) => ({
      id: row.id,
      checked_in_at: row.checked_in_at,
      is_late: Boolean(row.is_late),
      minutes_late: Number(row.minutes_late ?? 0),
      source: row.source,
      staff: {
        profiles: {
          full_name: row.full_name,
          username: row.username,
        },
      },
    }));
  }

  const { token, expiresAt } = await issueRotatingQrToken(qrId, secret, 30);

  return NextResponse.json({
    ok: true,
    qrId,
    label,
    rotationSeconds,
    cutoffTimeIst,
    checkDateIst,
    todayCheckIns,
    token,
    expiresAt,
  });
}
