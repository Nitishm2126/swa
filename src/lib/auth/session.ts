import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ROLE_HOME } from '../constants';
import type { ProfileRow, UserRole } from '../database.types';
import { createSupabaseServerClient } from '../supabase/server';

export const SESSION_COOKIE_NAME = 'swa_sid';

export interface ActiveSession {
  userId: string;
  profile: ProfileRow;
}

/**
 * Loads the authenticated user's profile and enforces:
 *   1. Account must be ACTIVE
 *   2. Single active session for STUDENT and BUYER accounts (PRD v2.2 #17)
 */
export async function getActiveSession(): Promise<ActiveSession | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single<ProfileRow>();

  if (error || !profile || profile.status !== 'ACTIVE') {
    return null;
  }

  if (profile.role === 'STUDENT' || profile.role === 'BUYER') {
    const cookieStore = await cookies();
    const clientSid = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!clientSid || !profile.active_session_id || clientSid !== profile.active_session_id) {
      return null;
    }
  }

  return { userId: user.id, profile };
}

/**
 * Server-side route guard for protected portals.
 * Redirects unauthenticated users to /login, forced-reset users to
 * /change-password, and wrong-role users to their own portal home.
 */
export async function requireRole(allowed: UserRole[]): Promise<ActiveSession> {
  const session = await getActiveSession();
  if (!session) {
    return redirect('/login');
  }
  if (session.profile.must_change_password) {
    return redirect('/change-password');
  }
  if (!allowed.includes(session.profile.role)) {
    return redirect(ROLE_HOME[session.profile.role]);
  }
  return session;
}
