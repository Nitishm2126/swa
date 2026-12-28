import { NextResponse } from 'next/server';
import { getActiveSession } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Returns the logged-in staff member's assigned batches and recent sessions
 * (used by /staff/attendance right after QR check-in).
 */
export async function GET() {
  const session = await getActiveSession();
  if (!session || (session.profile.role !== 'STAFF' && session.profile.role !== 'ADMIN')) {
    return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const query = supabase
    .from('sessions')
    .select('id, starts_at, ends_at, status, room, batches(id, code, name), subjects(id, name)')
    .order('starts_at', { ascending: false })
    .limit(20);

  if (session.profile.role === 'STAFF') {
    query.eq('staff_id', session.userId);
  }

  const { data: sessions, error } = await query;
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, sessions: sessions ?? [] });
}
