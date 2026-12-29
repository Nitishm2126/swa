import { getDb, newId } from './db/d1';

interface AuditEntry {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
}

/**
 * Writes an append-only record to `audit_logs` in Cloudflare D1.
 */
export async function recordAuditLog(entry: AuditEntry): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    await db
      .prepare(
        `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, old_values, new_values)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        newId(),
        entry.actorId,
        entry.action,
        entry.entityType,
        entry.entityId,
        entry.oldValues ? JSON.stringify(entry.oldValues) : null,
        entry.newValues ? JSON.stringify(entry.newValues) : null,
      )
      .run();
  } catch (err) {
    console.error(
      JSON.stringify({ event: 'audit_log_failed', action: entry.action, err: String(err) }),
    );
  }
}
