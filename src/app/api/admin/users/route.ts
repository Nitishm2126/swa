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

const deleteUserSchema = z.object({
  profile_id: z.string().min(1),
});

/**
 * Safely deletes a STAFF or STUDENT account when no immutable academic/financial
 * history is attached. Refuses deletion of ADMIN accounts, self, or accounts
 * with linked historical records (advising Deactivate to preserve audit/FY data).
 */
export async function DELETE(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = deleteUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Missing profile_id.' }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const target = await db
    .prepare('SELECT id, username, full_name, role FROM profiles WHERE id = ?')
    .bind(parsed.data.profile_id)
    .first<{ id: string; username: string; full_name: string; role: string }>();

  if (!target) {
    return NextResponse.json({ ok: false, error: 'Account not found.' }, { status: 404 });
  }
  if (target.id === guard.session.userId) {
    return NextResponse.json(
      { ok: false, error: 'You cannot delete your own active admin account.' },
      { status: 400 },
    );
  }
  if (target.role !== 'STAFF' && target.role !== 'STUDENT') {
    return NextResponse.json(
      { ok: false, error: 'Permanent delete is supported only for STAFF and STUDENT accounts.' },
      { status: 400 },
    );
  }

  // Check linked historical/immutable records before deleting
  const checks =
    target.role === 'STUDENT'
      ? [
          {
            label: 'attendance records',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM attendance_records WHERE student_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'marks records',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM student_marks WHERE student_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'quiz attempts',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM quiz_attempts WHERE student_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'fee records / receipts',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM fee_records WHERE student_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'payment orders',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM payment_orders WHERE profile_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
        ]
      : [
          {
            label: 'staff attendance records',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM staff_attendance_records WHERE staff_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'scheduled sessions',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM sessions WHERE staff_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'attendance logs recorded',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM attendance_records WHERE recorded_by = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'marks entered',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM student_marks WHERE entered_by = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'progress logs',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM progress_updates WHERE staff_id = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'created quizzes',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM quizzes WHERE created_by = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
          {
            label: 'published announcements',
            row: await db
              .prepare('SELECT COUNT(*) AS cnt FROM announcements WHERE published_by = ?')
              .bind(target.id)
              .first<{ cnt: number }>(),
          },
        ];

  const blockers = checks.filter((c) => Number(c.row?.cnt ?? 0) > 0).map((c) => c.label);
  if (blockers.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `Cannot permanently delete @${target.username} because linked historical data exists (${blockers.join(', ')}). Use Deactivate instead to preserve records.`,
      },
      { status: 409 },
    );
  }

  const statements =
    target.role === 'STUDENT'
      ? [
          db.prepare('DELETE FROM auth_sessions WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM announcement_reads WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM consent_records WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM material_views WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM material_entitlements WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM batch_enrollments WHERE student_id = ?').bind(target.id),
          db.prepare('DELETE FROM students WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM profiles WHERE id = ?').bind(target.id),
        ]
      : [
          db.prepare('DELETE FROM auth_sessions WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM announcement_reads WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM material_views WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM material_entitlements WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM staff_assignments WHERE staff_id = ?').bind(target.id),
          db.prepare('DELETE FROM staff WHERE profile_id = ?').bind(target.id),
          db.prepare('DELETE FROM profiles WHERE id = ?').bind(target.id),
        ];

  try {
    await db.batch(statements);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: `Could not delete @${target.username} due to linked records. Use Deactivate instead.`,
      },
      { status: 409 },
    );
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: `DELETE_${target.role}`,
    entityType: 'profiles',
    entityId: target.id,
    oldValues: { username: target.username, full_name: target.full_name, role: target.role },
  });

  return NextResponse.json({ ok: true, deleted: target.username });
}
