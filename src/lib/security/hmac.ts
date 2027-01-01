import { formatIST } from '../constants';

const encoder = new TextEncoder();

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * Constant-time string comparison using Web Crypto safe byte XOR.
 * Avoids timing side channels on Cloudflare Workers.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const ab = encoder.encode(a);
  const bb = encoder.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export async function signHmacHex(payload: string, secret: string): Promise<string> {
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyHmacHex(
  payload: string,
  expectedHex: string,
  secret: string,
): Promise<boolean> {
  const actualHex = await signHmacHex(payload, secret);
  return constantTimeEqual(actualHex, expectedHex.toLowerCase());
}

export type QrScanMode = 'IN' | 'OUT';

/**
 * Creates a short-lived rotating staff check-in/out QR token (`payload.sig`).
 * Uses Web Crypto API so it runs natively on Cloudflare Workers.
 */
export async function issueRotatingQrToken(
  qrId: string,
  secret: string,
  ttlSeconds = 30,
  nowMs = Date.now(),
  mode: QrScanMode = 'IN',
): Promise<{ token: string; expiresAt: number; mode: QrScanMode }> {
  const exp = nowMs + ttlSeconds * 1000;
  const nonce = toBase64Url(crypto.getRandomValues(new Uint8Array(12)));
  const payloadStr = JSON.stringify({ q: qrId, m: mode, exp, n: nonce });
  const encodedPayload = toBase64Url(encoder.encode(payloadStr));
  const sig = await signHmacHex(encodedPayload, secret);
  return { token: `${encodedPayload}.${sig}`, expiresAt: exp, mode };
}

export async function verifyRotatingQrToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): Promise<
  { ok: true; qrId: string; mode: QrScanMode; expiresAt: number } | { ok: false; reason: string }
> {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: 'Malformed QR token.' };
  }
  const [encodedPayload, sig] = parts;
  const valid = await verifyHmacHex(encodedPayload, sig, secret);
  if (!valid) {
    return { ok: false, reason: 'Invalid QR signature.' };
  }
  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedPayload))) as {
      q?: unknown;
      m?: unknown;
      exp?: unknown;
    };
    if (typeof decoded.q !== 'string' || typeof decoded.exp !== 'number') {
      return { ok: false, reason: 'Invalid QR payload.' };
    }
    if (nowMs > decoded.exp) {
      return { ok: false, reason: 'QR code expired. Scan the latest code on the Admin screen.' };
    }
    const mode: QrScanMode = decoded.m === 'OUT' ? 'OUT' : 'IN';
    return { ok: true, qrId: decoded.q, mode, expiresAt: decoded.exp };
  } catch {
    return { ok: false, reason: 'Unreadable QR payload.' };
  }
}

export function buildForensicWatermark(fullName: string, username: string): string {
  return `${fullName} · @${username} · ${formatIST()}`;
}
