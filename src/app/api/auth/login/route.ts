import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ROLE_HOME } from '@/lib/constants';
import type { ProfileRow } from '@/lib/database.types';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { usernameToAuthEmail } from '@/lib/auth/username';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validation';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Enter a valid username/password.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Authentication backend is not configured yet. Connect Supabase env vars first.',
      },
      { status: 503 },
    );
  }

  const authEmail = usernameToAuthEmail(parsed.data.username);
  const { data: authData, error: signInErr } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password: parsed.data.password,
  });

  if (signInErr || !authData.user) {
    return NextResponse.json(
      { ok: false, error: 'Invalid username or password.' },
      { status: 401 },
    );
  }

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single<ProfileRow>();

  if (profileErr || !profile || profile.status !== 'ACTIVE') {
    await supabase.auth.signOut();
    return NextResponse.json(
      { ok: false, error: 'This account is inactive. Please contact administration.' },
      { status: 403 },
    );
  }

  // Rotate single active session ID for STUDENT and BUYER (PRD v2.2 #17)
  const admin = createSupabaseAdminClient();
  const nextSessionId = crypto.randomUUID();
  if (admin) {
    await admin
      .from('profiles')
      .update({
        active_session_id:
          profile.role === 'STUDENT' || profile.role === 'BUYER'
            ? nextSessionId
            : profile.active_session_id,
        last_login_at: new Date().toISOString(),
      })
      .eq('id', profile.id);
  }

  if (profile.role === 'STUDENT' || profile.role === 'BUYER') {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, nextSessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  const redirectTo = profile.must_change_password ? '/change-password' : ROLE_HOME[profile.role];
  return NextResponse.json({ ok: true, redirectTo });
}
