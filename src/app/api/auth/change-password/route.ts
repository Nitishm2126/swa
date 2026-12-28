import { NextResponse } from 'next/server';
import { getActiveSession } from '@/lib/auth/session';
import { ROLE_HOME } from '@/lib/constants';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { changePasswordSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Check your new password.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Auth backend unavailable.' }, { status: 503 });
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (admin) {
    await admin.from('profiles').update({ must_change_password: false }).eq('id', session.userId);
  }

  return NextResponse.json({ ok: true, redirectTo: ROLE_HOME[session.profile.role] });
}
