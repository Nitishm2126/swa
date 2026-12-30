import type { UserRole } from '../database.types';

/**
 * Returns active batch IDs assigned to a STAFF member.
 * ADMIN always bypasses batch scoping via `isAdminRole`.
 */
export async function getAssignedBatchIds(db: D1Database, staffId: string): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT DISTINCT batch_id FROM staff_assignments
       WHERE staff_id = ? AND assigned_until IS NULL`,
    )
    .bind(staffId)
    .all<{ batch_id: string }>();
  return (results ?? []).map((r) => r.batch_id);
}

export async function canAccessBatch(
  db: D1Database,
  userId: string,
  role: UserRole,
  batchId: string | null | undefined,
): Promise<boolean> {
  if (role === 'ADMIN') return true;
  if (!batchId) return false;
  const row = await db
    .prepare(
      `SELECT id FROM staff_assignments
       WHERE staff_id = ? AND batch_id = ? AND assigned_until IS NULL
       LIMIT 1`,
    )
    .bind(userId, batchId)
    .first();
  return row !== null;
}

export async function canAccessStudent(
  db: D1Database,
  userId: string,
  role: UserRole,
  studentId: string,
): Promise<boolean> {
  if (role === 'ADMIN') return true;
  const row = await db
    .prepare(
      `SELECT be.id
       FROM batch_enrollments be
       JOIN staff_assignments sa ON sa.batch_id = be.batch_id
       WHERE be.student_id = ? AND be.left_at IS NULL
         AND sa.staff_id = ? AND sa.assigned_until IS NULL
       LIMIT 1`,
    )
    .bind(studentId, userId)
    .first();
  return row !== null;
}
