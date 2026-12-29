import { createSupabaseAdminClient } from './supabase/admin';

interface AuditEntry {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
}

/**
 * Writes an append-only record to `audit_logs` via trusted server client.
 */
export async function recordAuditLog(entry: AuditEntry): Promise<void> {
  const admin = createSupabaseAdminClient();
  if (!admin) return;
  const { error } = await admin.from('audit_logs').insert({
    actor_id: entry.actorId,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    old_values: entry.oldValues ?? null,
    new_values: entry.newValues ?? null,
  });
  if (error) {
    console.error(
      JSON.stringify({ event: 'audit_log_failed', action: entry.action, code: error.code }),
    );
  }
}
