import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { hashPassword } from '@/lib/auth/password';
import { getDb, newId } from '@/lib/db/d1';
import { createStudentSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results } = await db
    .prepare(
      `SELECT s.*, p.username, p.full_name, p.status, p.phone, p.email, b.code AS board_code
       FROM students s
       JOIN profiles p ON p.id = s.profile_id
       JOIN boards b ON b.id = s.board_id
       ORDER BY s.created_at DESC`,
    )
    .all<Record<string, unknown>>();

  const students = (results ?? []).map((r) => ({
    ...r,
    profiles: {
      username: r.username,
      full_name: r.full_name,
      status: r.status,
      phone: r.phone,
      email: r.email,
    },
    boards: { code: r.board_code },
  }));

  return NextResponse.json({ ok: true, students });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Check student fields.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const board = await db
    .prepare('SELECT id FROM boards WHERE code = ?')
    .bind(parsed.data.board_code)
    .first<{ id: string }>();
  if (!board) {
    return NextResponse.json({ ok: false, error: 'Board not found.' }, { status: 400 });
  }

  const profileId = newId();
  const passwordHash = await hashPassword(parsed.data.temp_password);
  const today = new Date().toISOString().slice(0, 10);

  const statements = [
    db
      .prepare(
        `INSERT INTO profiles (id, username, full_name, password_hash, role, status, email, phone, must_change_password)
         VALUES (?, ?, ?, ?, 'STUDENT', 'ACTIVE', ?, ?, 1)`,
      )
      .bind(
        profileId,
        parsed.data.username,
        parsed.data.full_name,
        passwordHash,
        parsed.data.email || null,
        parsed.data.phone || null,
      ),
    db
      .prepare(
        `INSERT INTO students (profile_id, admission_no, grade, board_id, parent_name, parent_phone, school_name, joined_on)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        profileId,
        parsed.data.admission_no,
        parsed.data.grade,
        board.id,
        parsed.data.parent_name,
        parsed.data.parent_phone,
        parsed.data.school_name || null,
        today,
      ),
    db
      .prepare(
        `INSERT INTO consent_records (id, profile_id, guardian_name, guardian_phone, consent_version, recorded_by)
         VALUES (?, ?, ?, ?, '1.0', ?)`,
      )
      .bind(
        newId(),
        profileId,
        parsed.data.parent_name,
        parsed.data.parent_phone,
        guard.session.userId,
      ),
  ];

  if (parsed.data.batch_id) {
    statements.push(
      db
        .prepare(
          `INSERT INTO batch_enrollments (id, batch_id, student_id, joined_at)
           VALUES (?, ?, ?, ?)`,
        )
        .bind(newId(), parsed.data.batch_id, profileId, today),
    );
  }

  try {
    await db.batch(statements);
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_STUDENT',
    entityType: 'students',
    entityId: profileId,
    newValues: {
      username: parsed.data.username,
      admission_no: parsed.data.admission_no,
      grade: parsed.data.grade,
      board_code: parsed.data.board_code,
    },
  });

  return NextResponse.json({ ok: true, id: profileId }, { status: 201 });
}
