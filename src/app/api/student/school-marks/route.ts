import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const submitSchoolMarkSchema = z
  .object({
    exam_name: z.string().trim().min(2).max(120),
    subject_id: z.string().uuid(),
    exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    max_marks: z.coerce.number().positive().max(1000),
    obtained_marks: z.coerce.number().min(0).max(1000),
  })
  .refine((d) => d.obtained_marks <= d.max_marks, {
    message: 'Obtained marks cannot exceed maximum marks.',
    path: ['obtained_marks'],
  });

export async function GET() {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const [{ data: marks }, { data: subjects }] = await Promise.all([
    supabase
      .from('student_marks')
      .select(
        'id, max_marks, obtained_marks, verification_status, created_at, examinations(title, exam_date, subjects(name))',
      )
      .eq('student_id', guard.session.userId)
      .eq('origin', 'SCHOOL')
      .order('created_at', { ascending: false }),
    supabase.from('subjects').select('id, name').eq('is_active', true).order('name'),
  ]);

  return NextResponse.json({ ok: true, marks: marks ?? [], subjects: subjects ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = submitSchoolMarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid school mark.' },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: year } = await admin
    .from('academic_years')
    .select('id')
    .eq('is_current', true)
    .single();
  if (!year) {
    return NextResponse.json({ ok: false, error: 'No active academic year.' }, { status: 400 });
  }

  const { data: exam, error: exErr } = await admin
    .from('examinations')
    .insert({
      title: parsed.data.exam_name,
      origin: 'SCHOOL',
      academic_year_id: year.id,
      subject_id: parsed.data.subject_id,
      exam_date: parsed.data.exam_date,
      max_marks: parsed.data.max_marks,
      is_published: false,
      created_by: guard.session.userId,
    })
    .select('id')
    .single();
  if (exErr || !exam) {
    return NextResponse.json(
      { ok: false, error: exErr?.message || 'Exam create error.' },
      { status: 400 },
    );
  }

  const { data: mark, error: mErr } = await admin
    .from('student_marks')
    .insert({
      examination_id: exam.id,
      student_id: guard.session.userId,
      origin: 'SCHOOL',
      max_marks: parsed.data.max_marks,
      obtained_marks: parsed.data.obtained_marks,
      is_absent: false,
      verification_status: 'PENDING',
      entered_by: guard.session.userId,
    })
    .select('*')
    .single();
  if (mErr) {
    return NextResponse.json({ ok: false, error: mErr.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'SUBMIT_SCHOOL_MARK',
    entityType: 'student_marks',
    entityId: mark.id,
    newValues: {
      exam_name: parsed.data.exam_name,
      obtained_marks: parsed.data.obtained_marks,
      max_marks: parsed.data.max_marks,
    },
  });

  return NextResponse.json({ ok: true, mark }, { status: 201 });
}
