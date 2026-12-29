import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createQuizSchema = z.object({
  title: z.string().trim().min(2).max(160),
  instructions: z.string().trim().max(1000).optional(),
  subject_id: z.string().uuid(),
  batch_id: z.string().uuid(),
  duration_minutes: z.coerce.number().int().min(5).max(240),
  opens_at: z.string().min(10),
  closes_at: z.string().min(10),
  reveal_policy: z.enum(['IMMEDIATE', 'AFTER_DEADLINE', 'NEVER']).default('AFTER_DEADLINE'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
});

export async function GET() {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('quizzes')
    .select('*, subjects(name)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, quizzes: data ?? [] });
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

  const parsed = createQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid quiz payload.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: quiz, error } = await supabase
    .from('quizzes')
    .insert({
      title: parsed.data.title,
      instructions: parsed.data.instructions ?? null,
      subject_id: parsed.data.subject_id,
      created_by: guard.session.userId,
      duration_minutes: parsed.data.duration_minutes,
      opens_at: parsed.data.opens_at,
      closes_at: parsed.data.closes_at,
      reveal_policy: parsed.data.reveal_policy,
      status: parsed.data.status,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await supabase.from('quiz_assignments').insert({
    quiz_id: quiz.id,
    batch_id: parsed.data.batch_id,
  });

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_QUIZ',
    entityType: 'quizzes',
    entityId: quiz.id,
    newValues: { title: quiz.title, reveal_policy: quiz.reveal_policy },
  });

  return NextResponse.json({ ok: true, quiz }, { status: 201 });
}
