import { NextResponse } from 'next/server';
import { getDb } from '../db/d1';

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return (forwarded.split(',')[0] ?? 'unknown').trim();
  return 'unknown';
}

/**
 * Atomic fixed-window rate limiter backed by Cloudflare D1.
 * Gracefully allows requests if DB binding is unavailable during local unit tests.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const db = getDb();
  if (!db) return { ok: true };

  const now = Math.floor(Date.now() / 1000);
  const nextExpiry = now + windowSeconds;

  try {
    const row = await db
      .prepare(
        `INSERT INTO rate_limits (key, count, window_expires_at)
         VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN rate_limits.window_expires_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
           window_expires_at = CASE WHEN rate_limits.window_expires_at <= ? THEN ? ELSE rate_limits.window_expires_at END
         RETURNING count, window_expires_at`,
      )
      .bind(key, nextExpiry, now, now, nextExpiry)
      .first<{ count: number; window_expires_at: number }>();

    if (row && row.count > limit) {
      const retryAfter = Math.max(1, row.window_expires_at - now);
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: 'Too many requests. Please wait a moment and try again.' },
          { status: 429, headers: { 'Retry-After': String(retryAfter) } },
        ),
      };
    }
  } catch {
    // Do not take the site down if rate_limits migration hasn't run yet.
    return { ok: true };
  }

  return { ok: true };
}
