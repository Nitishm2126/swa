import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ROLE_HOME } from '../constants';
import type { ProfileRow, UserRole } from '../database.types';
import { getDb, newId } from '../db/d1';
import { sha256Hex } from './password';

export const SESSION_COOKIE_NAME = 'swa_sid';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface ActiveSession {
  userId: string;
  profile: ProfileRow;
}

/**
 * Creates a cryptographically random opaque session token stored SHA-256 hashed in D1.
 * For STUDENT and BUYER roles, revokes all prior sessions to enforce single-device access.
 */
export async function createSessionCookie(profile: ProfileRow): Promise<void> {
  const db = getDb();
  if (!db) return;

  const rawBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = Array.from(rawBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const tokenHash = await sha256Hex(token);
  const sessionId = newId();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  if (profile.role === 'STUDENT' || profile.role === 'BUYER') {
    await db.prepare('DELETE FROM auth_sessions WHERE profile_id = ?').bind(profile.id).run();
    await db
      .prepare('UPDATE profiles SET active_session_id = ?, last_login_at = ? WHERE id = ?')
      .bind(sessionId, new Date().toISOString(), profile.id)
      .run();
  } else {
    await db
      .prepare('UPDATE profiles SET last_login_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), profile.id)
      .run();
  }

  await db
    .prepare(
      'INSERT INTO auth_sessions (id, token_hash, profile_id, expires_at) VALUES (?, ?, ?, ?)',
    )
    .bind(sessionId, tokenHash, profile.id, expiresAt)
    .run();

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const db = getDb();
    if (db) {
      const tokenHash = await sha256Hex(token);
      await db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(tokenHash).run();
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Loads the authenticated user's profile from Cloudflare D1 and enforces:
 *   1. Non-expired session token present in `auth_sessions`
 *   2. Account must be ACTIVE
 *   3. Single active session for STUDENT and BUYER accounts
 */
export async function getActiveSession(): Promise<ActiveSession | null> {
  const db = getDb();
  if (!db) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT p.*, s.id AS session_row_id, s.expires_at AS session_expires_at
       FROM auth_sessions s
       JOIN profiles p ON p.id = s.profile_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first<
      Omit<ProfileRow, 'must_change_password'> & {
        session_row_id: string;
        session_expires_at: string;
        must_change_password: number;
      }
    >();

  if (!row) return null;
  if (Date.now() > new Date(row.session_expires_at).getTime()) {
    await db.prepare('DELETE FROM auth_sessions WHERE id = ?').bind(row.session_row_id).run();
    return null;
  }
  if (row.status !== 'ACTIVE') return null;

  if (
    (row.role === 'STUDENT' || row.role === 'BUYER') &&
    row.active_session_id &&
    row.active_session_id !== row.session_row_id
  ) {
    return null;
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

  return { userId: profile.id, profile };
}

/**
 * Server-side route guard for protected portals.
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
