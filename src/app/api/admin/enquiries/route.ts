import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { updateEnquirySchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('enquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, enquiries: data });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: { id?: string } & Record<string, unknown>;
  try {
    body = (await request.json()) as { id?: string } & Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ ok: false, error: 'Missing enquiry id.' }, { status: 400 });
  }

  const parsed = updateEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid status.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('enquiries')
    .update({
      status: parsed.data.status,
      internal_notes: parsed.data.internal_notes ?? null,
      handled_by: guard.session.userId,
    })
    .eq('id', body.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPDATE_ENQUIRY_STATUS',
    entityType: 'enquiries',
    entityId: body.id,
    newValues: parsed.data,
  });

  return NextResponse.json({ ok: true, enquiry: data });
}
