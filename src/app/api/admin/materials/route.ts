import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createMaterialSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,80}$/),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1000).optional(),
  grade: z.coerce.number().int().min(7).max(12).optional(),
  board_code: z.enum(['MATRIC', 'CBSE']).optional(),
  subject_id: z.string().uuid().optional(),
  category_id: z.string().uuid().optional(),
  is_free: z.boolean().default(false),
  price_rupees: z.coerce.number().min(0).default(0),
  default_access_days: z.coerce.number().int().min(1).max(730).default(90),
  is_published: z.boolean().default(false),
});

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('materials')
    .select('*, boards(code), subjects(name), material_categories(name)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, materials: data ?? [] });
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

  const parsed = createMaterialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid material fields.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  let boardId: string | null = null;
  if (parsed.data.board_code) {
    const { data: board } = await supabase
      .from('boards')
      .select('id')
      .eq('code', parsed.data.board_code)
      .single();
    boardId = board?.id ?? null;
  }

  const pricePaise = parsed.data.is_free ? 0 : Math.round(parsed.data.price_rupees * 100);
  const { data, error } = await supabase
    .from('materials')
    .insert({
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      grade: parsed.data.grade ?? null,
      board_id: boardId,
      subject_id: parsed.data.subject_id ?? null,
      category_id: parsed.data.category_id ?? null,
      is_free: parsed.data.is_free,
      price_paise: pricePaise,
      default_access_days: parsed.data.default_access_days,
      is_published: parsed.data.is_published,
      created_by: guard.session.userId,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_MATERIAL',
    entityType: 'materials',
    entityId: data.id,
    newValues: { slug: data.slug, price_paise: pricePaise },
  });

  return NextResponse.json({ ok: true, material: data }, { status: 201 });
}
