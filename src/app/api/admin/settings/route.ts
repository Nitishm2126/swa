import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { academySettingsSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase.from('academy_settings').select('*').eq('id', 1).single();
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, settings: data });
}

export async function PUT(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = academySettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid settings.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: prev } = await supabase.from('academy_settings').select('*').eq('id', 1).single();
  const { data, error } = await supabase
    .from('academy_settings')
    .update({ ...parsed.data, updated_by: guard.session.userId })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPDATE_ACADEMY_SETTINGS',
    entityType: 'academy_settings',
    entityId: '1',
    oldValues: prev ?? null,
    newValues: parsed.data,
  });

  return NextResponse.json({ ok: true, settings: data });
}
