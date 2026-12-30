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

export async function putMaterialPdf(objectKey: string, bytes: Uint8Array): Promise<void> {
  return putPrivateObject(MATERIALS_BUCKET_NAME, objectKey, bytes, 'application/pdf');
}

export async function getMaterialPdf(objectKey: string): Promise<ArrayBuffer | null> {
  return getPrivateObject(MATERIALS_BUCKET_NAME, objectKey);
}

/**
 * Stores a private file in a named bucket (e.g., `materials` or `school-mark-proofs`).
 */
export async function putPrivateObject(
  bucketName: string,
  objectKey: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<void> {
  const r2 = getMaterialsBucket();
  if (r2) {
    const key = bucketName === MATERIALS_BUCKET_NAME ? objectKey : `${bucketName}/${objectKey}`;
    await r2.put(key, bytes, {
      httpMetadata: { contentType },
    });
    return;
  }

  const supa = getSupabaseStorageConfig();
  if (!supa) {
    throw new Error('MATERIALS_STORAGE_UNAVAILABLE');
  }

  const endpoint = `${supa.url}/storage/v1/object/${encodeURIComponent(bucketName)}/${encodeObjectPath(objectKey)}`;
  const body = new Uint8Array(bytes).buffer as ArrayBuffer;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${supa.serviceRoleKey}`,
      apikey: supa.serviceRoleKey,
      'Content-Type': contentType,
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
 * Reads a private file from a named bucket; returns null if not found.
 */
export async function getPrivateObject(
  bucketName: string,
  objectKey: string,
): Promise<ArrayBuffer | null> {
  const r2 = getMaterialsBucket();
  if (r2) {
    const key = bucketName === MATERIALS_BUCKET_NAME ? objectKey : `${bucketName}/${objectKey}`;
    const obj = await r2.get(key);
    return obj ? await obj.arrayBuffer() : null;
  }

  const supa = getSupabaseStorageConfig();
  if (!supa) {
    throw new Error('MATERIALS_STORAGE_UNAVAILABLE');
  }

  const endpoint = `${supa.url}/storage/v1/object/${encodeURIComponent(bucketName)}/${encodeObjectPath(objectKey)}`;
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
