import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { hashPassword } from '@/lib/auth/password';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const userActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('DEACTIVATE'),
    profile_id: z.string().min(1),
  }),
  z.object({
    action: z.literal('REACTIVATE'),
    profile_id: z.string().min(1),
  }),
  z.object({
    action: z.literal('RESET_PASSWORD'),
    profile_id: z.string().min(1),
    temp_password: z.string().min(6).max(64),
  }),
  z.object({
    action: z.literal('TRANSFER_BATCH'),
    profile_id: z.string().min(1),
    batch_id: z.string().min(1),
  }),
]);

/**
 * Admin account lifecycle endpoint:
 * - DEACTIVATE: soft-deactivates account and revokes all active sessions immediately
 * - REACTIVATE: restores ACTIVE status
 * - RESET_PASSWORD: sets one-time temp password (forced change on next login) + revokes sessions
 * - TRANSFER_BATCH: closes active enrollment history and opens a new effective-dated enrollment
 */
export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = userActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid user action.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const target = await db
    .prepare('SELECT id, username, role, status FROM profiles WHERE id = ?')
    .bind(parsed.data.profile_id)
    .first<{ id: string; username: string; role: string; status: string }>();

  if (!target) {
    return NextResponse.json({ ok: false, error: 'Account not found.' }, { status: 404 });
  }

  const now = nowIso();
  if (parsed.data.action === 'DEACTIVATE') {
    if (target.id === guard.session.userId) {
      return NextResponse.json(
        { ok: false, error: 'You cannot deactivate your own active admin account.' },
        { status: 400 },
      );
    }
    await db.batch([
      db
        .prepare(
          "UPDATE profiles SET status = 'INACTIVE', active_session_id = NULL, updated_at = ? WHERE id = ?",
        )
        .bind(now, target.id),
      db.prepare('DELETE FROM auth_sessions WHERE profile_id = ?').bind(target.id),
    ]);
    await recordAuditLog({
      actorId: guard.session.userId,
      action: 'DEACTIVATE_ACCOUNT',
      entityType: 'profiles',
      entityId: target.id,
      oldValues: { status: target.status },
      newValues: { status: 'INACTIVE' },
    });
    return NextResponse.json({ ok: true, status: 'INACTIVE' });
  }

  if (parsed.data.action === 'REACTIVATE') {
    await db
      .prepare("UPDATE profiles SET status = 'ACTIVE', updated_at = ? WHERE id = ?")
      .bind(now, target.id)
      .run();
    await recordAuditLog({
      actorId: guard.session.userId,
      action: 'REACTIVATE_ACCOUNT',
      entityType: 'profiles',
      entityId: target.id,
      oldValues: { status: target.status },
      newValues: { status: 'ACTIVE' },
    });
    return NextResponse.json({ ok: true, status: 'ACTIVE' });
  }

  if (parsed.data.action === 'RESET_PASSWORD') {
    const hash = await hashPassword(parsed.data.temp_password);
    await db.batch([
      db
        .prepare(
          'UPDATE profiles SET password_hash = ?, must_change_password = 1, active_session_id = NULL, updated_at = ? WHERE id = ?',
        )
        .bind(hash, now, target.id),
      db.prepare('DELETE FROM auth_sessions WHERE profile_id = ?').bind(target.id),
    ]);
    await recordAuditLog({
      actorId: guard.session.userId,
      action: 'RESET_TEMP_PASSWORD',
      entityType: 'profiles',
      entityId: target.id,
      newValues: { must_change_password: true },
    });
    return NextResponse.json({ ok: true });
  }

  // TRANSFER_BATCH (effective-dated enrollment swap preserving history)
  const today = new Date().toISOString().slice(0, 10);
  await db.batch([
    db
      .prepare('UPDATE batch_enrollments SET left_at = ? WHERE student_id = ? AND left_at IS NULL')
      .bind(today, target.id),
    db
      .prepare(
        'INSERT INTO batch_enrollments (id, batch_id, student_id, joined_at) VALUES (?, ?, ?, ?)',
      )
      .bind(newId(), parsed.data.batch_id, target.id, today),
  ]);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'TRANSFER_STUDENT_BATCH',
    entityType: 'students',
    entityId: target.id,
    newValues: { batch_id: parsed.data.batch_id, effective_date: today },
  });

  return NextResponse.json({ ok: true });
}
