import { NextResponse } from 'next/server';
import { formatIST } from '@/lib/constants';
import { getDb } from '@/lib/db/d1';

export async function GET() {
  const db = getDb();
  let dbHealthy = false;
  if (db) {
    try {
      await db.prepare('SELECT 1 AS ok').first();
      dbHealthy = true;
    } catch {
      dbHealthy = false;
    }
  }

  return NextResponse.json({
    ok: true,
    service: 'skill-wings-academy',
    timestampUtc: new Date().toISOString(),
    timestampIst: formatIST(),
    database: 'cloudflare-d1',
    dbConfigured: db !== null,
    dbHealthy,
  });
}
