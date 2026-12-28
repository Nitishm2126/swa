import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { usernameToAuthEmail } from '@/lib/auth/username';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createStaffSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('staff')
    .select(
      'profile_id, specialization, joined_on, profiles(username, full_name, phone, email, status)',
    )
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, staff: data });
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

  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid staff details.' },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY is required to provision staff.' },
      { status: 503 },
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
      role: 'STAFF',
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
    role: 'STAFF',
    status: 'ACTIVE',
    email: parsed.data.email || null,
    phone: parsed.data.phone,
    must_change_password: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(uid);
    return NextResponse.json({ ok: false, error: profileErr.message }, { status: 400 });
  }

  const { error: staffErr } = await admin.from('staff').insert({
    profile_id: uid,
    specialization: parsed.data.specialization || null,
  });

  if (staffErr) {
    await admin.from('profiles').delete().eq('id', uid);
    await admin.auth.admin.deleteUser(uid);
    return NextResponse.json({ ok: false, error: staffErr.message }, { status: 400 });
  }

  if (parsed.data.batch_id && parsed.data.subject_id) {
    await admin.from('staff_assignments').insert({
      staff_id: uid,
      batch_id: parsed.data.batch_id,
      subject_id: parsed.data.subject_id,
    });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_STAFF',
    entityType: 'staff',
    entityId: uid,
    newValues: { username: parsed.data.username, full_name: parsed.data.full_name },
  });

  return NextResponse.json({ ok: true, id: uid, username: parsed.data.username }, { status: 201 });
}
