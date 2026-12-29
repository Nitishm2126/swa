import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Returns reference dropdown options (batches, subjects, students) scoped
 * to Admin/Staff via RLS so forms always use live DB UUIDs.
 */
export async function GET() {
  const guard = await requireApiRole(['ADMIN', 'STAFF']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const [{ data: batches }, { data: subjects }, { data: students }] = await Promise.all([
    supabase
      .from('batches')
      .select('id, code, name, grade')
      .eq('is_archived', false)
      .order('grade'),
    supabase.from('subjects').select('id, code, name').eq('is_active', true).order('name'),
    supabase
      .from('students')
      .select('profile_id, admission_no, grade, profiles(full_name, username)')
      .order('admission_no'),
  ]);

  return NextResponse.json({
    ok: true,
    batches: batches ?? [],
    subjects: subjects ?? [],
    students: students ?? [],
  });
}
