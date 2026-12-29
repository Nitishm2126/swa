import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

/**
 * Lists published quizzes assigned to the student's active batch(es)
 * and their own attempts (never leaks correct options).
 */
export async function GET() {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: enrollments } = await admin
    .from('batch_enrollments')
    .select('batch_id')
    .eq('student_id', guard.session.userId)
    .is('left_at', null);

  const batchIds = (enrollments ?? []).map((e) => e.batch_id);
  if (batchIds.length === 0) {
    return NextResponse.json({ ok: true, quizzes: [], attempts: [] });
  }

  const { data: assignments } = await admin
    .from('quiz_assignments')
    .select('quiz_id')
    .in('batch_id', batchIds);

  const quizIds = Array.from(new Set((assignments ?? []).map((a) => a.quiz_id)));
  if (quizIds.length === 0) {
    return NextResponse.json({ ok: true, quizzes: [], attempts: [] });
  }

  const [{ data: quizzes }, { data: attempts }] = await Promise.all([
    admin
      .from('quizzes')
      .select(
        'id, title, instructions, duration_minutes, opens_at, closes_at, reveal_policy, subjects(name)',
      )
      .in('id', quizIds)
      .eq('status', 'PUBLISHED')
      .order('closes_at', { ascending: true }),
    admin
      .from('quiz_attempts')
      .select('id, quiz_id, attempt_no, started_at, expires_at, submitted_at, score, max_score')
      .eq('student_id', guard.session.userId),
  ]);

  return NextResponse.json({ ok: true, quizzes: quizzes ?? [], attempts: attempts ?? [] });
}
