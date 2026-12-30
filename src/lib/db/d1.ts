import { env } from 'cloudflare:workers';

interface WorkerBindings {
  DB?: D1Database;
  MATERIALS_BUCKET?: R2Bucket;
  QR_HMAC_SECRET?: string;
  SUPABASE_STORAGE_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

function getBindings(): WorkerBindings {
  return env as unknown as WorkerBindings;
}

export function getDb(): D1Database | null {
  return getBindings().DB ?? null;
}

export function getMaterialsBucket(): R2Bucket | null {
  return getBindings().MATERIALS_BUCKET ?? null;
}

export function getSupabaseStorageConfig(): { url: string; serviceRoleKey: string } | null {
  const bindings = getBindings();
  const procEnv = typeof process !== 'undefined' ? process.env : undefined;
  const rawUrl =
    bindings.SUPABASE_STORAGE_URL ||
    bindings.NEXT_PUBLIC_SUPABASE_URL ||
    procEnv?.SUPABASE_STORAGE_URL ||
    procEnv?.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = bindings.SUPABASE_SERVICE_ROLE_KEY || procEnv?.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl || !serviceRoleKey) return null;
  if (rawUrl.includes('replace-with') || serviceRoleKey.includes('replace-with')) return null;
  return { url: rawUrl.replace(/\/+$/, ''), serviceRoleKey };
}

export function getQrHmacSecret(): string | null {
  const bindingVal = getBindings().QR_HMAC_SECRET;
  const procVal = typeof process !== 'undefined' ? process.env.QR_HMAC_SECRET : undefined;
  const secret = bindingVal || procVal;
  if (!secret || secret.includes('replace-with')) return null;
  return secret;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}

/**
 * Generates the next gap-free sequential non-GST FY receipt number on D1
 * using an atomic UPSERT ... RETURNING statement (e.g., SWA/2026-27/0001).
 */
export async function nextReceiptNumber(db: D1Database, fyLabel: string): Promise<string> {
  const row = await db
    .prepare(
      `INSERT INTO receipt_sequences (fy_label, last_number) VALUES (?, 1)
       ON CONFLICT(fy_label) DO UPDATE SET last_number = last_number + 1
       RETURNING last_number`,
    )
    .bind(fyLabel)
    .first<{ last_number: number }>();
  const num = row?.last_number ?? 1;
  return `SWA/${fyLabel}/${String(num).padStart(4, '0')}`;
}
