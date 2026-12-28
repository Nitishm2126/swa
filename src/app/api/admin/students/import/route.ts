import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { usernameToAuthEmail } from '@/lib/auth/username';
import { parseCsv } from '@/lib/csv';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createStudentSchema } from '@/lib/validation';

/**
 * Bulk CSV student importer with dry-run preview.
 * Required columns: username,temp_password,full_name,admission_no,grade,board_code,parent_name,parent_phone
 * Optional columns: email,phone,school_name
 */
export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: { csv?: string; dryRun?: boolean };
  try {
    body = (await request.json()) as { csv?: string; dryRun?: boolean };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const dryRun = body.dryRun !== false;
  const { rows } = parseCsv(body.csv ?? '');
  if (rows.length === 0) {
    return NextResponse.json({ ok: false, error: 'CSV contains no data rows.' }, { status: 400 });
  }

  const validRows: Array<ReturnType<typeof createStudentSchema.parse>> = [];
  const rowErrors: Array<{ row: number; error: string }> = [];

  rows.forEach((raw, idx) => {
    const parsed = createStudentSchema.safeParse({
      username: raw.username,
      temp_password: raw.temp_password,
      full_name: raw.full_name,
      admission_no: raw.admission_no,
      grade: raw.grade,
      board_code: (raw.board_code ?? '').toUpperCase(),
      email: raw.email ?? '',
      phone: raw.phone ?? '',
      parent_name: raw.parent_name,
      parent_phone: raw.parent_phone,
      school_name: raw.school_name ?? '',
      consent_confirmed: (raw.consent_confirmed ?? 'true').toLowerCase() === 'true',
    });

    if (!parsed.success) {
      rowErrors.push({
        row: idx + 2,
        error: parsed.error.issues[0]?.message || 'Invalid row',
      });
    } else {
      validRows.push(parsed.data);
    }
  });

  if (dryRun || rowErrors.length > 0) {
    return NextResponse.json({
      ok: rowErrors.length === 0,
      dryRun: true,
      total: rows.length,
      validCount: validRows.length,
      errors: rowErrors,
      preview: validRows.slice(0, 10).map((r) => ({
        username: r.username,
        full_name: r.full_name,
        admission_no: r.admission_no,
        grade: r.grade,
        board_code: r.board_code,
      })),
    });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: boards } = await admin.from('boards').select('id, code');
  const boardMap = new Map((boards ?? []).map((b) => [b.code, b.id]));

  let createdCount = 0;
  const insertErrors: Array<{ username: string; error: string }> = [];

  for (const row of validRows) {
    const boardId = boardMap.get(row.board_code);
    if (!boardId) {
      insertErrors.push({ username: row.username, error: `Unknown board ${row.board_code}` });
      continue;
    }

    const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
      email: usernameToAuthEmail(row.username),
      password: row.temp_password,
      email_confirm: true,
      user_metadata: { username: row.username, full_name: row.full_name, role: 'STUDENT' },
    });

    if (authErr || !authUser.user) {
      insertErrors.push({ username: row.username, error: authErr?.message || 'Auth create error' });
      continue;
    }

    const uid = authUser.user.id;
    const { error: pErr } = await admin.from('profiles').insert({
      id: uid,
      username: row.username,
      full_name: row.full_name,
      role: 'STUDENT',
      status: 'ACTIVE',
      email: row.email || null,
      phone: row.phone || null,
      must_change_password: true,
    });

    if (pErr) {
      await admin.auth.admin.deleteUser(uid);
      insertErrors.push({ username: row.username, error: pErr.message });
      continue;
    }

    const { error: sErr } = await admin.from('students').insert({
      profile_id: uid,
      admission_no: row.admission_no,
      grade: row.grade,
      board_id: boardId,
      parent_name: row.parent_name,
      parent_phone: row.parent_phone,
      school_name: row.school_name || null,
    });

    if (sErr) {
      await admin.from('profiles').delete().eq('id', uid);
      await admin.auth.admin.deleteUser(uid);
      insertErrors.push({ username: row.username, error: sErr.message });
      continue;
    }

    await admin.from('consent_records').insert({
      profile_id: uid,
      guardian_name: row.parent_name,
      guardian_phone: row.parent_phone,
      consent_version: '1.0',
      recorded_by: guard.session.userId,
    });

    createdCount += 1;
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'BULK_IMPORT_STUDENTS',
    entityType: 'students',
    entityId: 'csv-import',
    newValues: { createdCount, failedCount: insertErrors.length },
  });

  return NextResponse.json({
    ok: insertErrors.length === 0,
    createdCount,
    insertErrors,
  });
}
