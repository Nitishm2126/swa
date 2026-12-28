import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createProgressSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('progress_updates')
    .select('*, batches(name, code), subjects(name)')
    .order('taught_on', { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, updates: data });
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

  const parsed = createProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid progress update.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('progress_updates')
    .insert({
      batch_id: parsed.data.batch_id,
      subject_id: parsed.data.subject_id,
      staff_id: guard.session.userId,
      taught_on: parsed.data.taught_on,
      topic_covered: parsed.data.topic_covered,
      lesson_description: parsed.data.lesson_description || null,
      syllabus_percent: parsed.data.syllabus_percent ?? null,
      homework: parsed.data.homework || null,
      remarks: parsed.data.remarks || null,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_PROGRESS_UPDATE',
    entityType: 'progress_updates',
    entityId: data.id,
    newValues: { topic_covered: parsed.data.topic_covered, taught_on: parsed.data.taught_on },
  });

  return NextResponse.json({ ok: true, update: data }, { status: 201 });
}
