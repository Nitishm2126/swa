import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { evaluateStaffCheckInLate } from '@/lib/attendance/late';
import { requireApiRole } from '@/lib/auth/api-guard';
import { verifyRotatingQrToken } from '@/lib/security/hmac';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { qrCheckInSchema } from '@/lib/validation';

/**
 * Staff QR self-attendance check-in (check-in only, once per day, late flag).
 * Also returns the staff member's assigned batches so the UI immediately
 * takes them into marking student attendance (no paper register needed).
 */
export async function POST(request: Request) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = qrCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid QR code payload.' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: activeQr } = await admin
    .from('staff_attendance_qr')
    .select('id, hmac_secret')
    .eq('is_active', true)
    .limit(1)
    .single();

  if (!activeQr) {
    return NextResponse.json({ ok: false, error: 'No active Admin QR found.' }, { status: 404 });
  }

  const verified = await verifyRotatingQrToken(parsed.data.token, activeQr.hmac_secret);
  if (!verified.ok) {
    return NextResponse.json({ ok: false, error: verified.reason }, { status: 400 });
  }

  const { data: settings } = await admin
    .from('academy_settings')
    .select('default_staff_cutoff_time')
    .eq('id', 1)
    .single();

  const lateCheck = evaluateStaffCheckInLate(settings?.default_staff_cutoff_time ?? '18:10');

  const { data: existing } = await admin
    .from('staff_attendance_records')
    .select('id, checked_in_at, is_late, minutes_late')
    .eq('staff_id', guard.session.userId)
    .eq('check_date', lateCheck.checkDateIst)
    .maybeSingle();

  const { data: assignments } = await admin
    .from('staff_assignments')
    .select('batch_id, subject_id, batches(id, code, name, schedule_summary), subjects(id, name)')
    .eq('staff_id', guard.session.userId)
    .is('assigned_until', null);

  if (existing) {
    return NextResponse.json({
      ok: true,
      alreadyCheckedIn: true,
      checkIn: existing,
      assignments: assignments ?? [],
      redirectTo: '/staff/attendance',
    });
  }

  const { data: inserted, error: insertErr } = await admin
    .from('staff_attendance_records')
    .insert({
      staff_id: guard.session.userId,
      check_date: lateCheck.checkDateIst,
      qr_id: activeQr.id,
      source: 'QR',
      is_late: lateCheck.isLate,
      minutes_late: lateCheck.minutesLate,
    })
    .select('*')
    .single();

  if (insertErr) {
    return NextResponse.json({ ok: false, error: insertErr.message }, { status: 500 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'STAFF_QR_CHECK_IN',
    entityType: 'staff_attendance_records',
    entityId: inserted.id,
    newValues: {
      check_date: lateCheck.checkDateIst,
      is_late: lateCheck.isLate,
      minutes_late: lateCheck.minutesLate,
    },
  });

  return NextResponse.json(
    {
      ok: true,
      alreadyCheckedIn: false,
      checkIn: inserted,
      assignments: assignments ?? [],
      redirectTo: '/staff/attendance',
    },
    { status: 201 },
  );
}
