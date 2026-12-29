import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const addQuestionSchema = z.object({
  prompt: z.string().trim().min(3).max(800),
  marks: z.coerce.number().positive().max(100).default(1),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(300),
        is_correct: z.boolean(),
      }),
    )
    .min(2)
    .max(6)
    .refine((opts) => opts.some((o) => o.is_correct), {
      message: 'Mark at least one option as correct.',
    }),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: quizId } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('quiz_questions')
    .select('id, prompt, marks, position, quiz_options(id, label, is_correct, position)')
    .eq('quiz_id', quizId)
    .order('position');

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, questions: data ?? [] });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: quizId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = addQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid question.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { count } = await supabase
    .from('quiz_questions')
    .select('*', { count: 'exact', head: true })
    .eq('quiz_id', quizId);

  const { data: question, error: qErr } = await supabase
    .from('quiz_questions')
    .insert({
      quiz_id: quizId,
      prompt: parsed.data.prompt,
      marks: parsed.data.marks,
      position: (count ?? 0) + 1,
    })
    .select('*')
    .single();
  if (qErr || !question) {
    return NextResponse.json(
      { ok: false, error: qErr?.message || 'Insert failed.' },
      { status: 400 },
    );
  }

  const optRows = parsed.data.options.map((o, idx) => ({
    question_id: question.id,
    label: o.label,
    is_correct: o.is_correct,
    position: idx + 1,
  }));
  const { error: oErr } = await supabase.from('quiz_options').insert(optRows);
  if (oErr) {
    return NextResponse.json({ ok: false, error: oErr.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'ADD_QUIZ_QUESTION',
    entityType: 'quizzes',
    entityId: quizId,
    newValues: { question_id: question.id, marks: parsed.data.marks },
  });

  return NextResponse.json({ ok: true, question }, { status: 201 });
}
