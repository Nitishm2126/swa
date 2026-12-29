import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createExamSchema = z.object({
  title: z.string().trim().min(2).max(120),
  batch_id: z.string().uuid(),
  subject_id: z.string().uuid(),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  max_marks: z.coerce.number().positive().max(1000),
  pass_marks: z.coerce.number().min(0).max(1000).optional(),
  is_published: z.boolean().default(false),
});

export async function GET() {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('examinations')
    .select('*, batches(name, code), subjects(name)')
    .eq('origin', 'TUITION')
    .order('exam_date', { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, exams: data });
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

  const parsed = createExamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid exam payload.' },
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
      { ok: false, error: 'No current academic year found.' },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from('examinations')
    .insert({
      title: parsed.data.title,
      origin: 'TUITION',
      academic_year_id: year.id,
      batch_id: parsed.data.batch_id,
      subject_id: parsed.data.subject_id,
      exam_date: parsed.data.exam_date,
      max_marks: parsed.data.max_marks,
      pass_marks: parsed.data.pass_marks ?? null,
      is_published: parsed.data.is_published,
      created_by: guard.session.userId,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_TUITION_EXAM',
    entityType: 'examinations',
    entityId: data.id,
    newValues: parsed.data,
  });

  return NextResponse.json({ ok: true, exam: data }, { status: 201 });
}
