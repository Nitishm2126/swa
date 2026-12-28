import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createBatchSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('batches')
    .select('id, code, name, grade, capacity, schedule_summary, is_archived, boards(code, name)')
    .order('grade', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, batches: data });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid batch fields.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: board } = await supabase
    .from('boards')
    .select('id')
    .eq('code', parsed.data.board_code)
    .single();
  const { data: year } = await supabase
    .from('academic_years')
    .select('id')
    .eq('is_current', true)
    .single();

  if (!board || !year) {
    return NextResponse.json(
      { ok: false, error: 'Run seed.sql first to populate boards and current academic year.' },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from('batches')
    .insert({
      code: parsed.data.code,
      name: parsed.data.name,
      grade: parsed.data.grade,
      board_id: board.id,
      academic_year_id: year.id,
      capacity: parsed.data.capacity,
      schedule_summary: parsed.data.schedule_summary,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_BATCH',
    entityType: 'batches',
    entityId: data.id,
    newValues: parsed.data,
  });

  return NextResponse.json({ ok: true, batch: data }, { status: 201 });
}
