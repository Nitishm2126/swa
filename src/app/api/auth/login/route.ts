import { NextResponse } from 'next/server';
import { ROLE_HOME } from '@/lib/constants';
import type { ProfileRow } from '@/lib/database.types';
import { verifyPassword } from '@/lib/auth/password';
import { createSessionCookie } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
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

  const ip = getClientIp(request);
  const rl = await checkRateLimit(`login:${ip}:${parsed.data.username}`, 10, 900);
  if (!rl.ok) return rl.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: 'Cloudflare D1 binding (DB) is not configured.' },
      { status: 503 },
    );
  }

  const row = await db
    .prepare('SELECT * FROM profiles WHERE username = ?')
    .bind(parsed.data.username)
    .first<
      Omit<ProfileRow, 'must_change_password'> & {
        password_hash: string;
        must_change_password: number;
      }
    >();

  if (!row) {
    return NextResponse.json(
      { ok: false, error: 'Invalid username or password.' },
      { status: 401 },
    );
  }

  const passwordOk = await verifyPassword(parsed.data.password, row.password_hash);
  if (!passwordOk) {
    return NextResponse.json(
      { ok: false, error: 'Invalid username or password.' },
      { status: 401 },
    );
  }

  if (row.status !== 'ACTIVE') {
    return NextResponse.json(
      { ok: false, error: 'This account is inactive. Please contact administration.' },
      { status: 403 },
    );
  }

  const profile: ProfileRow = {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    status: row.status,
    email: row.email,
    phone: row.phone,
    must_change_password: Boolean(row.must_change_password),
    active_session_id: row.active_session_id,
    last_login_at: row.last_login_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };

  await createSessionCookie(profile);

  const redirectTo = profile.must_change_password ? '/change-password' : ROLE_HOME[profile.role];
  return NextResponse.json({ ok: true, redirectTo });
}
