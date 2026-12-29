import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { z } from 'zod';

const actionSchema = z.object({
  action: z.enum(['START', 'SAVE', 'SUBMIT']),
  attempt_id: z.string().uuid().optional(),
  question_id: z.string().uuid().optional(),
  selected_option_id: z.string().uuid().optional(),
});

/**
 * Server-timed protected quiz engine:
 * - Never returns `is_correct` while attempting
 * - Enforces `expires_at = min(now + duration, closes_at)`
 * - Prevents duplicate final submissions
 * - Auto-evaluates objective MCQ answers on SUBMIT
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  const { id: quizId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid quiz action.' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: quiz } = await admin.from('quizzes').select('*').eq('id', quizId).single();
  if (!quiz || quiz.status !== 'PUBLISHED') {
    return NextResponse.json({ ok: false, error: 'Quiz is unavailable.' }, { status: 404 });
  }

  if (parsed.data.action === 'START') {
    const now = Date.now();
    if (now < new Date(quiz.opens_at).getTime()) {
      return NextResponse.json({ ok: false, error: 'Quiz has not opened yet.' }, { status: 400 });
    }
    if (now > new Date(quiz.closes_at).getTime()) {
      return NextResponse.json({ ok: false, error: 'Quiz deadline has passed.' }, { status: 400 });
    }

    const { data: existing } = await admin
      .from('quiz_attempts')
      .select('*')
      .eq('quiz_id', quizId)
      .eq('student_id', guard.session.userId)
      .order('attempt_no', { ascending: false })
      .limit(1)
      .maybeSingle();

    let attempt = existing;
    if (!attempt) {
      const expiresMs = Math.min(
        now + quiz.duration_minutes * 60_000,
        new Date(quiz.closes_at).getTime(),
      );
      const { data: created, error } = await admin
        .from('quiz_attempts')
        .insert({
          quiz_id: quizId,
          student_id: guard.session.userId,
          attempt_no: 1,
          expires_at: new Date(expiresMs).toISOString(),
        })
        .select('*')
        .single();
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
      attempt = created;
    }

    if (attempt.submitted_at) {
      return NextResponse.json(
        { ok: false, error: 'You have already submitted this quiz.', attempt },
        { status: 409 },
      );
    }

    // Strip `is_correct` unconditionally before sending to student client
    const { data: questions } = await admin
      .from('quiz_questions')
      .select('id, prompt, marks, position, quiz_options(id, label, position)')
      .eq('quiz_id', quizId)
      .order('position');

    const { data: saved } = await admin
      .from('quiz_responses')
      .select('question_id, selected_option_id')
      .eq('attempt_id', attempt.id);

    return NextResponse.json({
      ok: true,
      attempt,
      questions: questions ?? [],
      savedResponses: saved ?? [],
    });
  }

  if (!parsed.data.attempt_id) {
    return NextResponse.json({ ok: false, error: 'Missing attempt_id.' }, { status: 400 });
  }

  const { data: attempt } = await admin
    .from('quiz_attempts')
    .select('*')
    .eq('id', parsed.data.attempt_id)
    .eq('student_id', guard.session.userId)
    .single();
  if (!attempt) {
    return NextResponse.json({ ok: false, error: 'Attempt not found.' }, { status: 404 });
  }
  if (attempt.submitted_at) {
    return NextResponse.json({ ok: false, error: 'Attempt already submitted.' }, { status: 409 });
  }

  if (parsed.data.action === 'SAVE') {
    if (Date.now() > new Date(attempt.expires_at).getTime()) {
      return NextResponse.json({ ok: false, error: 'Time has expired.' }, { status: 400 });
    }
    if (!parsed.data.question_id || !parsed.data.selected_option_id) {
      return NextResponse.json(
        { ok: false, error: 'Missing question or option.' },
        { status: 400 },
      );
    }
    await admin.from('quiz_responses').upsert(
      {
        attempt_id: attempt.id,
        question_id: parsed.data.question_id,
        selected_option_id: parsed.data.selected_option_id,
        saved_at: new Date().toISOString(),
      },
      { onConflict: 'attempt_id,question_id' },
    );
    return NextResponse.json({ ok: true });
  }

  // SUBMIT — auto-evaluate server-side
  const [{ data: questions }, { data: responses }] = await Promise.all([
    admin
      .from('quiz_questions')
      .select('id, marks, quiz_options(id, is_correct)')
      .eq('quiz_id', quizId),
    admin
      .from('quiz_responses')
      .select('question_id, selected_option_id')
      .eq('attempt_id', attempt.id),
  ]);

  const respMap = new Map((responses ?? []).map((r) => [r.question_id, r.selected_option_id]));
  let maxScore = 0;
  let score = 0;
  const neg = Number(quiz.negative_marks ?? 0);

  for (const q of questions ?? []) {
    const qMarks = Number(q.marks);
    maxScore += qMarks;
    const chosen = respMap.get(q.id);
    if (!chosen) continue;
    const opts = (q.quiz_options as Array<{ id: string; is_correct: boolean }>) ?? [];
    const hit = opts.find((o) => o.id === chosen);
    if (hit?.is_correct) {
      score += qMarks;
    } else if (neg > 0) {
      score = Math.max(0, score - neg);
    }
  }

  const { data: finalized, error: updErr } = await admin
    .from('quiz_attempts')
    .update({
      submitted_at: new Date().toISOString(),
      score,
      max_score: maxScore,
    })
    .eq('id', attempt.id)
    .select('*')
    .single();
  if (updErr) return NextResponse.json({ ok: false, error: updErr.message }, { status: 400 });

  return NextResponse.json({
    ok: true,
    attempt: finalized,
    revealPolicy: quiz.reveal_policy,
  });
}
