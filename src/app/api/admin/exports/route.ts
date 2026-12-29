import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { toCsv } from '@/lib/csv';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type ExportType = 'students' | 'enquiries' | 'fees' | 'attendance';

/**
 * Admin-only CSV exporter with RFC-4180 quoting and spreadsheet formula neutralization.
 */
export async function GET(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const url = new URL(request.url);
  const type = url.searchParams.get('type') as ExportType | null;
  if (!type || !['students', 'enquiries', 'fees', 'attendance'].includes(type)) {
    return NextResponse.json(
      { ok: false, error: 'Use ?type=students|enquiries|fees|attendance.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  let headers: string[] = [];
  let rows: Array<Record<string, unknown>> = [];

  if (type === 'students') {
    const { data } = await supabase
      .from('students')
      .select(
        'admission_no, grade, parent_name, parent_phone, school_name, joined_on, boards(code), profiles(username, full_name, status)',
      )
      .order('admission_no');
    headers = [
      'admission_no',
      'username',
      'full_name',
      'status',
      'grade',
      'board',
      'parent_name',
      'parent_phone',
      'school_name',
      'joined_on',
    ];
    rows = (data ?? []).map((s) => {
      const p = s.profiles as unknown as {
        username?: string;
        full_name?: string;
        status?: string;
      } | null;
      const b = s.boards as unknown as { code?: string } | null;
      return {
        admission_no: s.admission_no,
        username: p?.username ?? '',
        full_name: p?.full_name ?? '',
        status: p?.status ?? '',
        grade: s.grade,
        board: b?.code ?? '',
        parent_name: s.parent_name,
        parent_phone: s.parent_phone,
        school_name: s.school_name ?? '',
        joined_on: s.joined_on,
      };
    });
  } else if (type === 'enquiries') {
    const { data } = await supabase
      .from('enquiries')
      .select('created_at, name, phone, grade, board, status, message, internal_notes')
      .order('created_at', { ascending: false });
    headers = [
      'created_at',
      'name',
      'phone',
      'grade',
      'board',
      'status',
      'message',
      'internal_notes',
    ];
    rows = (data ?? []) as Array<Record<string, unknown>>;
  } else if (type === 'fees') {
    const { data } = await supabase
      .from('fee_records')
      .select(
        'label, plan_type, base_amount, discount_amount, due_date, status, students(admission_no, profiles(full_name))',
      )
      .order('due_date', { ascending: false });
    headers = [
      'admission_no',
      'student_name',
      'label',
      'plan_type',
      'base_amount',
      'discount_amount',
      'net_due',
      'due_date',
      'status',
    ];
    rows = (data ?? []).map((f) => {
      const st = f.students as unknown as {
        admission_no?: string;
        profiles?: { full_name?: string } | null;
      } | null;
      return {
        admission_no: st?.admission_no ?? '',
        student_name: st?.profiles?.full_name ?? '',
        label: f.label,
        plan_type: f.plan_type,
        base_amount: f.base_amount,
        discount_amount: f.discount_amount,
        net_due: Number(f.base_amount) - Number(f.discount_amount),
        due_date: f.due_date,
        status: f.status,
      };
    });
  } else {
    const { data } = await supabase
      .from('attendance_records')
      .select(
        'recorded_at, status, batches(name), subjects(name), students(admission_no, profiles(full_name))',
      )
      .order('recorded_at', { ascending: false })
      .limit(1000);
    headers = ['recorded_at', 'admission_no', 'student_name', 'batch', 'subject', 'status'];
    rows = (data ?? []).map((a) => {
      const st = a.students as unknown as {
        admission_no?: string;
        profiles?: { full_name?: string } | null;
      } | null;
      const b = a.batches as unknown as { name?: string } | null;
      const sub = a.subjects as unknown as { name?: string } | null;
      return {
        recorded_at: a.recorded_at,
        admission_no: st?.admission_no ?? '',
        student_name: st?.profiles?.full_name ?? '',
        batch: b?.name ?? '',
        subject: sub?.name ?? '',
        status: a.status,
      };
    });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'EXPORT_CSV',
    entityType: type,
    entityId: 'bulk',
    newValues: { row_count: rows.length },
  });

  const csv = toCsv(headers, rows);
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="swa-${type}-${stamp}.csv"`,
      'Cache-Control': 'no-store, private',
    },
  });
}
