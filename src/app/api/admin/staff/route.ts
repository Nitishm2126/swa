import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { hashPassword } from '@/lib/auth/password';
import { getDb, newId } from '@/lib/db/d1';
import { createStaffSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results } = await db
    .prepare(
      `SELECT st.*, p.username, p.full_name, p.status, p.phone, p.email
       FROM staff st
       JOIN profiles p ON p.id = st.profile_id
       ORDER BY st.created_at DESC`,
    )
    .all<Record<string, unknown>>();

  const staff = (results ?? []).map((r) => ({
    ...r,
    profiles: {
      username: r.username,
      full_name: r.full_name,
      status: r.status,
      phone: r.phone,
      email: r.email,
    },
  }));

  return NextResponse.json({ ok: true, staff });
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

  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Check staff details.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const profileId = newId();
  const passwordHash = await hashPassword(parsed.data.temp_password);
  const today = new Date().toISOString().slice(0, 10);

  const statements = [
    db
      .prepare(
        `INSERT INTO profiles (id, username, full_name, password_hash, role, status, email, phone, must_change_password)
         VALUES (?, ?, ?, ?, 'STAFF', 'ACTIVE', ?, ?, 1)`,
      )
      .bind(
        profileId,
        parsed.data.username,
        parsed.data.full_name,
        passwordHash,
        parsed.data.email || null,
        parsed.data.phone,
      ),
    db
      .prepare(
        `INSERT INTO staff (profile_id, specialization, joined_on)
         VALUES (?, ?, ?)`,
      )
      .bind(profileId, parsed.data.specialization || null, today),
  ];

  if (parsed.data.batch_id && parsed.data.subject_id) {
    statements.push(
      db
        .prepare(
          `INSERT INTO staff_assignments (id, staff_id, batch_id, subject_id, assigned_from)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(newId(), profileId, parsed.data.batch_id, parsed.data.subject_id, today),
    );
  }

  try {
    await db.batch(statements);
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_STAFF',
    entityType: 'staff',
    entityId: profileId,
    newValues: { username: parsed.data.username, full_name: parsed.data.full_name },
  });

  return NextResponse.json(
    { ok: true, id: profileId, username: parsed.data.username },
    { status: 201 },
  );
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: { staff_id?: string; batch_id?: string; subject_id?: string };
  try {
    body = (await request.json()) as {
      staff_id?: string;
      batch_id?: string;
      subject_id?: string;
    };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.staff_id || !body.batch_id || !body.subject_id) {
    return NextResponse.json(
      { ok: false, error: 'Select faculty member, batch, and subject.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const today = new Date().toISOString().slice(0, 10);
  try {
    await db
      .prepare(
        `INSERT INTO staff_assignments (id, staff_id, batch_id, subject_id, assigned_from)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(newId(), body.staff_id, body.batch_id, body.subject_id, today)
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'ASSIGN_STAFF_BATCH',
    entityType: 'staff_assignments',
    entityId: body.staff_id,
    newValues: { batch_id: body.batch_id, subject_id: body.subject_id },
  });

  return NextResponse.json({ ok: true });
}
