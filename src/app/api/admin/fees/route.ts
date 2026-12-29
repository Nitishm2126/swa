import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createFeeSchema = z.object({
  student_id: z.string().uuid(),
  plan_type: z.enum(['MONTHLY', 'TERM', 'COURSE', 'CUSTOM']),
  label: z.string().trim().min(2).max(120),
  base_amount: z.coerce.number().min(0).max(500000),
  discount_amount: z.coerce.number().min(0).max(500000).default(0),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(300).optional(),
});

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('fee_records')
    .select('*, students(admission_no, profiles(full_name, username)), fee_payments(id, amount)')
    .order('due_date', { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, fees: data ?? [] });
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

  const parsed = createFeeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid fee record.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: year } = await supabase
    .from('academic_years')
    .select('id')
    .eq('is_current', true)
    .single();
  if (!year) {
    return NextResponse.json(
      { ok: false, error: 'No active academic year found.' },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from('fee_records')
    .insert({
      student_id: parsed.data.student_id,
      academic_year_id: year.id,
      plan_type: parsed.data.plan_type,
      label: parsed.data.label,
      base_amount: parsed.data.base_amount,
      discount_amount: parsed.data.discount_amount,
      due_date: parsed.data.due_date,
      status: 'DUE',
      notes: parsed.data.notes ?? null,
      created_by: guard.session.userId,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_FEE_RECORD',
    entityType: 'fee_records',
    entityId: data.id,
    newValues: { label: data.label, base_amount: data.base_amount },
  });

  return NextResponse.json({ ok: true, fee: data }, { status: 201 });
}
