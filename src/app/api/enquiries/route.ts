import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { enquirySchema } from '@/lib/validation';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Please review your enquiry details.',
      },
      { status: 400 },
    );
  }

  // Silently accept bots filling the hidden honeypot field
  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ ok: true });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Online enquiry storage is not connected yet (Supabase env missing). Please message us on WhatsApp.',
      },
      { status: 503 },
    );
  }

  const { error } = await supabase.from('enquiries').insert({
    name: parsed.data.name,
    phone: parsed.data.phone,
    grade: parsed.data.grade,
    board: parsed.data.board,
    message: parsed.data.message,
    status: 'NEW',
  });

  if (error) {
    console.error(JSON.stringify({ event: 'enquiry_insert_failed', code: error.code }));
    return NextResponse.json(
      { ok: false, error: 'Could not save enquiry right now. Please try WhatsApp.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
