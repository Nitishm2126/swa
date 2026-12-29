import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/auth/password';
import { getActiveSession } from '@/lib/auth/session';
import { ROLE_HOME } from '@/lib/constants';
import { getDb, nowIso } from '@/lib/db/d1';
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

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database unavailable.' }, { status: 503 });
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await db
    .prepare(
      'UPDATE profiles SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?',
    )
    .bind(nextHash, nowIso(), session.userId)
    .run();

  return NextResponse.json({ ok: true, redirectTo: ROLE_HOME[session.profile.role] });
}
