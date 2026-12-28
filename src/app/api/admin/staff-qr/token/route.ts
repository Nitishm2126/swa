import { NextResponse } from 'next/server';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireApiRole } from '@/lib/auth/api-guard';
import { issueRotatingQrToken } from '@/lib/security/hmac';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: qr } = await admin
    .from('staff_attendance_qr')
    .select('id, label, hmac_secret, rotation_seconds')
    .eq('is_active', true)
    .limit(1)
    .single();

  if (!qr) {
    return NextResponse.json(
      { ok: false, error: 'No active desk QR record found. Apply migration 000003.' },
      { status: 404 },
    );
  }

  const { data: settings } = await admin
    .from('academy_settings')
    .select('default_staff_cutoff_time')
    .eq('id', 1)
    .single();

  const ttlSeconds = Math.max(qr.rotation_seconds * 2, 30);
  const issued = await issueRotatingQrToken(qr.id, qr.hmac_secret, ttlSeconds);

  const { dateStr } = getIstDateAndTime();
  const { data: todayRecords } = await admin
    .from('staff_attendance_records')
    .select(
      'id, checked_in_at, is_late, minutes_late, source, staff(profiles(full_name, username))',
    )
    .eq('check_date', dateStr)
    .order('checked_in_at', { ascending: false });

  return NextResponse.json(
    {
      ok: true,
      label: qr.label,
      token: issued.token,
      expiresAt: issued.expiresAt,
      rotationSeconds: qr.rotation_seconds,
      cutoffTimeIst: settings?.default_staff_cutoff_time ?? '18:10',
      checkDateIst: dateStr,
      todayCheckIns: todayRecords ?? [],
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
