import { NextResponse } from 'next/server';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, getQrHmacSecret } from '@/lib/db/d1';
import { issueRotatingQrToken } from '@/lib/security/hmac';

export async function GET(request?: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const secret = getQrHmacSecret();
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'QR_HMAC_SECRET is not configured. Add it as a Worker secret.' },
      { status: 503 },
    );
  }

  const requestedDate = request ? new URL(request.url).searchParams.get('date') : null;
  const todayIst = getIstDateAndTime(new Date()).dateStr;
  const checkDateIst =
    requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : todayIst;
  const isPastDate = checkDateIst < todayIst;

  const db = getDb();
  let qrId = 'qr-desk-main';
  let label = 'Main Academy Desk';
  let rotationSeconds = 15;
  let cutoffTimeIst = '18:10';
  let todayCheckIns: Array<{
    id: string;
    staff_id: string;
    check_date: string;
    checked_in_at: string | null;
    checked_out_at: string | null;
    work_minutes: number | null;
    is_late: boolean;
    minutes_late: number;
    source: string;
    status: 'Not Checked In' | 'Checked In' | 'Checked Out' | 'Late' | 'Missing Checkout';
    staff: { profiles: { full_name: string; username: string } };
  }> = [];

  if (db) {
    const [desk, settings, staffRes, checkInsRes] = await Promise.all([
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
          `SELECT id AS staff_id, full_name, username FROM profiles WHERE role = 'STAFF' AND status = 'ACTIVE' ORDER BY full_name`,
        )
        .all<{ staff_id: string; full_name: string; username: string }>(),
      db
        .prepare(
          `SELECT r.id, r.staff_id, r.check_date, r.checked_in_at, r.checked_out_at, r.work_minutes,
                  r.is_late, r.minutes_late, r.source, p.full_name, p.username
           FROM staff_attendance_records r
           JOIN profiles p ON p.id = r.staff_id
           WHERE r.check_date = ?
           ORDER BY r.checked_in_at DESC`,
        )
        .bind(checkDateIst)
        .all<{
          id: string;
          staff_id: string;
          check_date: string;
          checked_in_at: string;
          checked_out_at: string | null;
          work_minutes: number | null;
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

    const byStaff = new Map((checkInsRes.results ?? []).map((r) => [r.staff_id, r]));
    const rows = staffRes.results ?? [];

    todayCheckIns = rows.map((st) => {
      const rec = byStaff.get(st.staff_id);
      if (!rec) {
        return {
          id: `absent-${st.staff_id}`,
          staff_id: st.staff_id,
          check_date: checkDateIst,
          checked_in_at: null,
          checked_out_at: null,
          work_minutes: null,
          is_late: false,
          minutes_late: 0,
          source: 'NONE',
          status: 'Not Checked In',
          staff: { profiles: { full_name: st.full_name, username: st.username } },
        };
      }
      const status = rec.checked_out_at
        ? 'Checked Out'
        : isPastDate
          ? 'Missing Checkout'
          : rec.is_late
            ? 'Late'
            : 'Checked In';
      return {
        id: rec.id,
        staff_id: rec.staff_id,
        check_date: rec.check_date,
        checked_in_at: rec.checked_in_at,
        checked_out_at: rec.checked_out_at,
        work_minutes: rec.work_minutes,
        is_late: Boolean(rec.is_late),
        minutes_late: Number(rec.minutes_late ?? 0),
        source: rec.source,
        status,
        staff: { profiles: { full_name: rec.full_name, username: rec.username } },
      };
    });

    // Include any historical records for staff no longer active
    for (const rec of checkInsRes.results ?? []) {
      if (!rows.some((r) => r.staff_id === rec.staff_id)) {
        const status = rec.checked_out_at
          ? 'Checked Out'
          : isPastDate
            ? 'Missing Checkout'
            : rec.is_late
              ? 'Late'
              : 'Checked In';
        todayCheckIns.push({
          id: rec.id,
          staff_id: rec.staff_id,
          check_date: rec.check_date,
          checked_in_at: rec.checked_in_at,
          checked_out_at: rec.checked_out_at,
          work_minutes: rec.work_minutes,
          is_late: Boolean(rec.is_late),
          minutes_late: Number(rec.minutes_late ?? 0),
          source: rec.source,
          status,
          staff: { profiles: { full_name: rec.full_name, username: rec.username } },
        });
      }
    }
  }

  const [inTok, outTok] = await Promise.all([
    issueRotatingQrToken(qrId, secret, 30, Date.now(), 'IN'),
    issueRotatingQrToken(qrId, secret, 30, Date.now(), 'OUT'),
  ]);

  return NextResponse.json({
    ok: true,
    qrId,
    label,
    rotationSeconds,
    cutoffTimeIst,
    checkDateIst,
    todayCheckIns,
    token: inTok.token,
    inToken: inTok.token,
    outToken: outTok.token,
    expiresAt: inTok.expiresAt,
  });
}
