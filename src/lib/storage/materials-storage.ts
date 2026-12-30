import { getMaterialsBucket, getSupabaseStorageConfig } from '@/lib/db/d1';

const MATERIALS_BUCKET_NAME = 'materials';

function encodeObjectPath(objectKey: string): string {
  return objectKey.split('/').map(encodeURIComponent).join('/');
}

/**
 * Checks whether a private PDF storage backend is configured
 * (Cloudflare R2 when bound, otherwise private Supabase Storage bucket).
 */
export function isMaterialsStorageConfigured(): boolean {
  return Boolean(getMaterialsBucket() || getSupabaseStorageConfig());
}

/**
 * Stores a validated PDF in private storage.
 * Priority: Cloudflare R2 (`MATERIALS_BUCKET`) -> Supabase Storage private `materials` bucket.
 */
export async function putMaterialPdf(objectKey: string, bytes: Uint8Array): Promise<void> {
  const r2 = getMaterialsBucket();
  if (r2) {
    await r2.put(objectKey, bytes, {
      httpMetadata: { contentType: 'application/pdf' },
    });
    return;
  }

  const supa = getSupabaseStorageConfig();
  if (!supa) {
    throw new Error('MATERIALS_STORAGE_UNAVAILABLE');
  }

  const endpoint = `${supa.url}/storage/v1/object/${MATERIALS_BUCKET_NAME}/${encodeObjectPath(objectKey)}`;
  const body = new Uint8Array(bytes).buffer as ArrayBuffer;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${supa.serviceRoleKey}`,
      apikey: supa.serviceRoleKey,
      'Content-Type': 'application/pdf',
      'x-upsert': 'true',
    },
    body,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`SUPABASE_STORAGE_UPLOAD_FAILED:${res.status}:${detail.slice(0, 200)}`);
  }
}

/**
 * Fetches a private PDF as raw bytes from whichever backend is configured.
 * Returns null if the object does not exist.
 */
export async function getMaterialPdf(objectKey: string): Promise<ArrayBuffer | null> {
  const r2 = getMaterialsBucket();
  if (r2) {
    const obj = await r2.get(objectKey);
    return obj ? await obj.arrayBuffer() : null;
  }

  const supa = getSupabaseStorageConfig();
  if (!supa) {
    throw new Error('MATERIALS_STORAGE_UNAVAILABLE');
  }

  const endpoint = `${supa.url}/storage/v1/object/${MATERIALS_BUCKET_NAME}/${encodeObjectPath(objectKey)}`;
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${supa.serviceRoleKey}`,
      apikey: supa.serviceRoleKey,
    },
  });

  if (res.status === 400 || res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`SUPABASE_STORAGE_READ_FAILED:${res.status}`);
  }
  return await res.arrayBuffer();
}
