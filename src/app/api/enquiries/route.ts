import { NextResponse } from 'next/server';
import { getDb, newId } from '@/lib/db/d1';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { enquirySchema } from '@/lib/validation';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Please check the form fields.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: 'Database binding is not configured yet.' },
      { status: 503 },
    );
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimit(`enquiry:${ip}`, 5, 3600);
  if (!rl.ok) return rl.response;

  const id = newId();
  try {
    await db
      .prepare(
        `INSERT INTO enquiries (id, name, phone, grade, board, message, status)
         VALUES (?, ?, ?, ?, ?, ?, 'NEW')`,
      )
      .bind(
        id,
        parsed.data.name,
        parsed.data.phone,
        parsed.data.grade,
        parsed.data.board,
        parsed.data.message,
      )
      .run();
  } catch (err) {
    console.error(JSON.stringify({ event: 'enquiry_insert_failed', err: String(err) }));
    return NextResponse.json(
      { ok: false, error: 'Could not save your enquiry right now. Please try WhatsApp.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
