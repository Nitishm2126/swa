import { ContentGuard } from '@/components/content-guard';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { buildForensicWatermark } from '@/lib/security/hmac';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface EntitlementRow {
  id: string;
  source: string;
  expires_at: string;
  materials: {
    id: string;
    title: string;
    description: string | null;
    page_count: number | null;
    preview_note: string | null;
    subjects: { name: string } | null;
    material_categories: { name: string } | null;
  } | null;
}

export default async function StudentMaterialsPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const watermark = buildForensicWatermark(profile.full_name, profile.username);
  const supabase = await createSupabaseServerClient();

  let entitlements: EntitlementRow[] = [];
  if (supabase) {
    const { data } = await supabase
      .from('material_entitlements')
      .select(
        'id, source, expires_at, materials(id, title, description, page_count, preview_note, subjects(name), material_categories(name))',
      )
      .eq('profile_id', userId)
      .eq('status', 'ACTIVE')
      .gt('expires_at', new Date().toISOString())
      .order('expires_at', { ascending: true });
    entitlements = (data as unknown as EntitlementRow[] | null) ?? [];
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="My Study Materials"
      subtitle="Time-limited, view-only access to assigned notes, question banks, and model papers (no downloads)."
      navItems={STUDENT_NAV}
    >
      <ContentGuard watermarkText={watermark}>
        <div className="space-y-4 p-6">
          {entitlements.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No active E-material entitlements yet. Materials assigned to your account appear here
              inside this watermarked view-only reader until their configured expiry date.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {entitlements.map((ent) => (
                <article
                  key={ent.id}
                  className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-canvas)] p-5"
                >
                  <p className="font-mono-num text-[11px] uppercase tracking-wide text-[var(--brand-gold)]">
                    {ent.materials?.material_categories?.name ?? 'Study Material'} &middot;{' '}
                    {ent.materials?.subjects?.name ?? 'General'}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-[var(--text-primary)]">
                    {ent.materials?.title ?? 'Untitled Material'}
                  </h2>
                  {ent.materials?.description && (
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                      {ent.materials.description}
                    </p>
                  )}
                  {ent.materials?.preview_note && (
                    <p className="mt-2 rounded bg-[var(--bg-subtle)] p-2.5 text-xs text-[var(--text-secondary)]">
                      {ent.materials.preview_note}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-3 font-mono-num text-[11px] text-[var(--text-muted)]">
                    <span>
                      {ent.materials?.page_count
                        ? `${ent.materials.page_count} pages`
                        : 'View-only'}
                    </span>
                    <span>
                      Valid until{' '}
                      {new Date(ent.expires_at).toLocaleDateString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
          <p className="border-t border-[var(--border-rule)] pt-3 text-[11px] text-[var(--text-muted)]">
            Protected viewer active: downloads and printing are disabled, and your watermark is
            stamped across every session. (Note: web browsers cannot guarantee blocking OS-level
            screenshots or a second phone camera.)
          </p>
        </div>
      </ContentGuard>
    </PortalShell>
  );
}
