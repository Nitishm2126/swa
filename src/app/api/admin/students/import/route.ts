import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { hashPassword } from '@/lib/auth/password';
import { parseCsv } from '@/lib/csv';
import { getDb, newId } from '@/lib/db/d1';
import { createStudentSchema } from '@/lib/validation';

interface ImportBody {
  csv?: string;
  dryRun?: boolean;
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: ImportBody;
  try {
    body = (await request.json()) as ImportBody;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.csv || typeof body.csv !== 'string') {
    return NextResponse.json({ ok: false, error: 'Paste CSV content first.' }, { status: 400 });
  }

  const { rows } = parseCsv(body.csv);
  if (rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'No student rows found in CSV.' },
      { status: 400 },
    );
  }

  const preview: Array<{ row: number; username: string; valid: boolean; error?: string }> = [];
  const validPayloads: Array<ReturnType<typeof createStudentSchema.parse>> = [];

  rows.forEach((raw, idx) => {
    const candidate = {
      username: raw.username ?? '',
      temp_password: raw.temp_password ?? '',
      full_name: raw.full_name ?? '',
      admission_no: raw.admission_no ?? '',
      grade: raw.grade ?? '',
      board_code: (raw.board_code ?? '').toUpperCase(),
      email: raw.email ?? '',
      phone: raw.phone ?? '',
      parent_name: raw.parent_name ?? '',
      parent_phone: raw.parent_phone ?? '',
      school_name: raw.school_name ?? '',
      consent_confirmed: ['true', 'yes', '1'].includes((raw.consent_confirmed ?? '').toLowerCase()),
    };
    const parsed = createStudentSchema.safeParse(candidate);
    if (!parsed.success) {
      preview.push({
        row: idx + 2,
        username: candidate.username || '(missing)',
        valid: false,
        error: parsed.error.issues[0]?.message || 'Invalid row',
      });
    } else {
      preview.push({ row: idx + 2, username: parsed.data.username, valid: true });
      validPayloads.push(parsed.data);
    }
  });

  if (body.dryRun !== false) {
    return NextResponse.json({
      ok: true,
      dryRun: true,
      totalRows: rows.length,
      validCount: validPayloads.length,
      errorCount: rows.length - validPayloads.length,
      preview,
    });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results: boards } = await db
    .prepare('SELECT id, code FROM boards')
    .all<{ id: string; code: string }>();
  const boardMap = new Map((boards ?? []).map((b) => [b.code, b.id]));
  const today = new Date().toISOString().slice(0, 10);

  let created = 0;
  const failures: Array<{ username: string; error: string }> = [];

  for (const item of validPayloads) {
    const boardId = boardMap.get(item.board_code);
    if (!boardId) {
      failures.push({ username: item.username, error: 'Board not found.' });
      continue;
    }
    const profileId = newId();
    const passwordHash = await hashPassword(item.temp_password);
    try {
      await db.batch([
        db
          .prepare(
            `INSERT INTO profiles (id, username, full_name, password_hash, role, status, email, phone, must_change_password)
             VALUES (?, ?, ?, ?, 'STUDENT', 'ACTIVE', ?, ?, 1)`,
          )
          .bind(
            profileId,
            item.username,
            item.full_name,
            passwordHash,
            item.email || null,
            item.phone || null,
          ),
        db
          .prepare(
            `INSERT INTO students (profile_id, admission_no, grade, board_id, parent_name, parent_phone, school_name, joined_on)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            profileId,
            item.admission_no,
            item.grade,
            boardId,
            item.parent_name,
            item.parent_phone,
            item.school_name || null,
            today,
          ),
        db
          .prepare(
            `INSERT INTO consent_records (id, profile_id, guardian_name, guardian_phone, consent_version, recorded_by)
             VALUES (?, ?, ?, ?, '1.0', ?)`,
          )
          .bind(newId(), profileId, item.parent_name, item.parent_phone, guard.session.userId),
      ]);
      created += 1;
    } catch (err) {
      failures.push({ username: item.username, error: String(err) });
    }
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'BULK_IMPORT_STUDENTS',
    entityType: 'students',
    entityId: 'csv-import',
    newValues: { created, failed: failures.length },
  });

  return NextResponse.json({ ok: true, dryRun: false, created, failures });
}
