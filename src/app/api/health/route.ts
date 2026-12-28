import { NextResponse } from 'next/server';
import { formatIST } from '@/lib/constants';
import { isSupabaseConfigured } from '@/lib/env';

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: 'skill-wings-academy',
      timestampUtc: new Date().toISOString(),
      timestampIst: formatIST(),
      supabaseConfigured: isSupabaseConfigured(),
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
