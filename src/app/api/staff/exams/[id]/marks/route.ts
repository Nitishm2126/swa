import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const saveMarksSchema = z.object({
  entries: z
    .array(
      z.object({
        student_id: z.string().uuid(),
        is_absent: z.boolean(),
        obtained_marks: z.coerce.number().min(0).max(1000).nullable(),
      }),
    )
    .min(1),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: examId } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: exam } = await supabase
    .from('examinations')
    .select('id, title, max_marks, batch_id')
    .eq('id', examId)
    .single();
  if (!exam) {
    return NextResponse.json({ ok: false, error: 'Exam not found.' }, { status: 404 });
  }

  const [{ data: marks }, { data: enrollments }] = await Promise.all([
    supabase
      .from('student_marks')
      .select('student_id, obtained_marks, is_absent, students(admission_no, profiles(full_name))')
      .eq('examination_id', examId),
    exam.batch_id
      ? supabase
          .from('batch_enrollments')
          .select('student_id, students(admission_no, profiles(full_name))')
          .eq('batch_id', exam.batch_id)
          .is('left_at', null)
      : Promise.resolve({ data: [] }),
  ]);

  return NextResponse.json({
    ok: true,
    exam,
    marks: marks ?? [],
    roster: enrollments ?? [],
  });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: examId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = saveMarksSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid marks payload.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: exam } = await supabase
    .from('examinations')
    .select('id, max_marks')
    .eq('id', examId)
    .single();
  if (!exam) {
    return NextResponse.json({ ok: false, error: 'Exam not found.' }, { status: 404 });
  }

  const rows = parsed.data.entries.map((entry) => ({
    examination_id: examId,
    student_id: entry.student_id,
    origin: 'TUITION',
    max_marks: exam.max_marks,
    obtained_marks: entry.is_absent ? null : entry.obtained_marks,
    is_absent: entry.is_absent,
    verification_status: 'APPROVED',
    entered_by: guard.session.userId,
  }));

  const { error } = await supabase
    .from('student_marks')
    .upsert(rows, { onConflict: 'examination_id,student_id' });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'SAVE_TUITION_MARKS',
    entityType: 'examinations',
    entityId: examId,
    newValues: { count: rows.length },
  });

  return NextResponse.json({ ok: true, savedCount: rows.length });
}
