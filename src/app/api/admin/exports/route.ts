import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { toCsv } from '@/lib/csv';
import { getDb } from '@/lib/db/d1';

type ExportType = 'students' | 'enquiries' | 'fees' | 'attendance';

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

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  let headers: string[] = [];
  let rows: Array<Record<string, unknown>> = [];

  if (type === 'students') {
    const { results } = await db
      .prepare(
        `SELECT s.admission_no, p.username, p.full_name, p.status, s.grade, b.code AS board,
                s.parent_name, s.parent_phone, s.school_name, s.joined_on
         FROM students s
         JOIN profiles p ON p.id = s.profile_id
         JOIN boards b ON b.id = s.board_id
         ORDER BY s.admission_no`,
      )
      .all<Record<string, unknown>>();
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
    rows = results ?? [];
  } else if (type === 'enquiries') {
    const { results } = await db
      .prepare(
        'SELECT created_at, name, phone, grade, board, status, message, internal_notes FROM enquiries ORDER BY created_at DESC',
      )
      .all<Record<string, unknown>>();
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
    rows = results ?? [];
  } else if (type === 'fees') {
    const { results } = await db
      .prepare(
        `SELECT s.admission_no, p.full_name AS student_name, f.label, f.plan_type,
                f.base_amount, f.discount_amount, (f.base_amount - f.discount_amount) AS net_due,
                f.due_date, f.status
         FROM fee_records f
         JOIN students s ON s.profile_id = f.student_id
         JOIN profiles p ON p.id = f.student_id
         ORDER BY f.due_date DESC`,
      )
      .all<Record<string, unknown>>();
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
    rows = results ?? [];
  } else {
    const { results } = await db
      .prepare(
        `SELECT a.recorded_at, s.admission_no, p.full_name AS student_name,
                b.name AS batch, sub.name AS subject, a.status
         FROM attendance_records a
         JOIN students s ON s.profile_id = a.student_id
         JOIN profiles p ON p.id = a.student_id
         JOIN batches b ON b.id = a.batch_id
         JOIN subjects sub ON sub.id = a.subject_id
         ORDER BY a.recorded_at DESC
         LIMIT 1000`,
      )
      .all<Record<string, unknown>>();
    headers = ['recorded_at', 'admission_no', 'student_name', 'batch', 'subject', 'status'];
    rows = results ?? [];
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
