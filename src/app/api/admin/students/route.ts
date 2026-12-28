import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { usernameToAuthEmail } from '@/lib/auth/username';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createStudentSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('students')
    .select(
      'profile_id, admission_no, grade, parent_name, parent_phone, school_name, joined_on, boards(code), profiles(username, full_name, status, email)',
    )
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, students: data });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid student details.' },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY is required to provision accounts.' },
      { status: 503 },
    );
  }

  const { data: board } = await admin
    .from('boards')
    .select('id')
    .eq('code', parsed.data.board_code)
    .single();
  if (!board) {
    return NextResponse.json(
      { ok: false, error: 'Board not found. Run seed.sql.' },
      { status: 400 },
    );
  }

  const authEmail = usernameToAuthEmail(parsed.data.username);
  const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
    email: authEmail,
    password: parsed.data.temp_password,
    email_confirm: true,
    user_metadata: {
      username: parsed.data.username,
      full_name: parsed.data.full_name,
      role: 'STUDENT',
    },
  });

  if (authErr || !authUser.user) {
    return NextResponse.json(
      { ok: false, error: authErr?.message || 'Could not create auth account.' },
      { status: 400 },
    );
  }

  const uid = authUser.user.id;
  const { error: profileErr } = await admin.from('profiles').insert({
    id: uid,
    username: parsed.data.username,
    full_name: parsed.data.full_name,
    role: 'STUDENT',
    status: 'ACTIVE',
    email: parsed.data.email || null,
    phone: parsed.data.phone || null,
    must_change_password: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(uid);
    return NextResponse.json({ ok: false, error: profileErr.message }, { status: 400 });
  }

  const { error: studentErr } = await admin.from('students').insert({
    profile_id: uid,
    admission_no: parsed.data.admission_no,
    grade: parsed.data.grade,
    board_id: board.id,
    parent_name: parsed.data.parent_name,
    parent_phone: parsed.data.parent_phone,
    school_name: parsed.data.school_name || null,
  });

  if (studentErr) {
    await admin.from('profiles').delete().eq('id', uid);
    await admin.auth.admin.deleteUser(uid);
    return NextResponse.json({ ok: false, error: studentErr.message }, { status: 400 });
  }

  await admin.from('consent_records').insert({
    profile_id: uid,
    guardian_name: parsed.data.parent_name,
    guardian_phone: parsed.data.parent_phone,
    consent_version: '1.0',
    recorded_by: guard.session.userId,
  });

  if (parsed.data.batch_id) {
    await admin.from('batch_enrollments').insert({
      batch_id: parsed.data.batch_id,
      student_id: uid,
    });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_STUDENT',
    entityType: 'students',
    entityId: uid,
    newValues: {
      username: parsed.data.username,
      admission_no: parsed.data.admission_no,
      grade: parsed.data.grade,
      board_code: parsed.data.board_code,
    },
  });

  return NextResponse.json({ ok: true, id: uid, username: parsed.data.username }, { status: 201 });
}
