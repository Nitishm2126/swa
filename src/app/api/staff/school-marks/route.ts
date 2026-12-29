import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const verifySchema = z.object({
  mark_id: z.string().uuid(),
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(400).optional(),
});

export async function GET() {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('student_marks')
    .select(
      'id, max_marks, obtained_marks, verification_status, created_at, examinations(title, exam_date, subjects(name)), students(admission_no, profiles(full_name))',
    )
    .eq('origin', 'SCHOOL')
    .eq('verification_status', 'PENDING')
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, pending: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid decision.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { error: updErr } = await supabase
    .from('student_marks')
    .update({ verification_status: parsed.data.decision })
    .eq('id', parsed.data.mark_id);

  if (updErr) {
    return NextResponse.json({ ok: false, error: updErr.message }, { status: 400 });
  }

  await supabase.from('mark_verifications').insert({
    mark_id: parsed.data.mark_id,
    reviewer_id: guard.session.userId,
    decision: parsed.data.decision,
    comment: parsed.data.comment ?? null,
  });

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'VERIFY_SCHOOL_MARK',
    entityType: 'student_marks',
    entityId: parsed.data.mark_id,
    newValues: { decision: parsed.data.decision, comment: parsed.data.comment ?? null },
  });

  return NextResponse.json({ ok: true });
}
