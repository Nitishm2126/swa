import { NextResponse } from 'next/server';
import type { UserRole } from '../database.types';
import { getActiveSession, type ActiveSession } from './session';

type GuardResult = { ok: true; session: ActiveSession } | { ok: false; response: NextResponse };

export async function requireApiRole(allowed: UserRole[]): Promise<GuardResult> {
  const session = await getActiveSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Authentication required.' },
        { status: 401 },
      ),
    };
  }
  if (session.profile.must_change_password) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error: 'Password change required before accessing portal resources.',
          redirectTo: '/change-password',
        },
        { status: 403 },
      ),
    };
  }
  if (!allowed.includes(session.profile.role)) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 }),
    };
  }
  return { ok: true, session };
}
