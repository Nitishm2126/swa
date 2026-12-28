import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { saveAttendanceRosterSchema } from '@/lib/validation';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: sessionId } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: sessionRow, error: sErr } = await supabase
    .from('sessions')
    .select('id, batch_id, subject_id, starts_at, ends_at, batches(name, code), subjects(name)')
    .eq('id', sessionId)
    .single();

  if (sErr || !sessionRow) {
    return NextResponse.json({ ok: false, error: 'Session not found.' }, { status: 404 });
  }

  const { data: enrollments } = await supabase
    .from('batch_enrollments')
    .select('student_id, students(admission_no, parent_phone, profiles(full_name, username))')
    .eq('batch_id', sessionRow.batch_id)
    .is('left_at', null);

  const { data: existing } = await supabase
    .from('attendance_records')
    .select('student_id, status')
    .eq('session_id', sessionId);

  const statusMap = new Map((existing ?? []).map((r) => [r.student_id, r.status]));
  const roster = (enrollments ?? []).map((e) => ({
    student_id: e.student_id,
    status: statusMap.get(e.student_id) ?? 'PRESENT',
    student: e.students,
  }));

  return NextResponse.json({ ok: true, session: sessionRow, roster });
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: sessionId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = saveAttendanceRosterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid roster entries.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: sessionRow } = await supabase
    .from('sessions')
    .select('id, batch_id, subject_id')
    .eq('id', sessionId)
    .single();

  if (!sessionRow) {
    return NextResponse.json({ ok: false, error: 'Session not found.' }, { status: 404 });
  }

  const rows = parsed.data.entries.map((entry) => ({
    session_id: sessionId,
    student_id: entry.student_id,
    batch_id: sessionRow.batch_id,
    subject_id: sessionRow.subject_id,
    status: entry.status,
    recorded_by: guard.session.userId,
  }));

  const { error } = await supabase
    .from('attendance_records')
    .upsert(rows, { onConflict: 'session_id,student_id' });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'SAVE_STUDENT_ATTENDANCE_ROSTER',
    entityType: 'sessions',
    entityId: sessionId,
    newValues: { count: rows.length, entries: parsed.data.entries },
  });

  return NextResponse.json({ ok: true, savedCount: rows.length });
}
