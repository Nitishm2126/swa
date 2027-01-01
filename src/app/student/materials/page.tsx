import { FolderLock } from 'lucide-react';
import { ContentGuard } from '@/components/content-guard';
import { MaterialReaderButton } from '@/components/material-reader-button';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';
import { buildForensicWatermark } from '@/lib/security/hmac';

interface EntitlementRow {
  id: string;
  material_id: string;
  expires_at: string;
  title: string;
  description: string | null;
  page_count: number | null;
  preview_note: string | null;
  storage_object_key: string | null;
  subject_name: string | null;
  category_name: string | null;
}

export default async function StudentMaterialsPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const watermark = buildForensicWatermark(profile.full_name, profile.username);
  const db = getDb();

  let entitlements: EntitlementRow[] = [];
  if (db) {
    const { results } = await db
      .prepare(
        `SELECT e.id, e.material_id, e.expires_at, m.title, m.description, m.page_count,
                m.preview_note, m.storage_object_key,
                s.name AS subject_name, c.name AS category_name
         FROM material_entitlements e
         JOIN materials m ON m.id = e.material_id
         LEFT JOIN subjects s ON s.id = m.subject_id
         LEFT JOIN material_categories c ON c.id = m.category_id
         WHERE e.profile_id = ? AND e.status = 'ACTIVE' AND e.expires_at > ?
         ORDER BY e.expires_at ASC`,
      )
      .bind(userId, new Date().toISOString())
      .all<EntitlementRow>();
    entitlements = results ?? [];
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
        <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3.5">
            <Badge tone="gold" dot mono>
              Protected Viewer Active
            </Badge>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              {entitlements.length} active material(s)
            </span>
          </div>

          {entitlements.length === 0 ? (
            <EmptyState
              icon={FolderLock}
              title="No active E-material entitlements yet"
              description="Materials assigned to your account appear inside this watermarked view-only reader until their configured expiry date."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {entitlements.map((ent) => (
                <article
                  key={ent.id}
                  className="surface-card surface-card-interactive flex flex-col rounded-[12px] p-4 sm:p-6"
                >
                  <p className="font-mono-num text-[11px] font-bold uppercase tracking-wide text-[var(--brand-gold)]">
                    {ent.category_name ?? 'Study Material'} &middot; {ent.subject_name ?? 'General'}
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-extrabold text-[var(--text-primary)]">
                    {ent.title}
                  </h2>
                  {ent.description && (
                    <p className="mt-1.5 flex-1 text-sm text-[var(--text-secondary)]">
                      {ent.description}
                    </p>
                  )}
                  {ent.preview_note && (
                    <p className="mt-3 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                      {ent.preview_note}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-4">
                    <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      <span>{ent.page_count ? `${ent.page_count} pages` : 'View-only'}</span>
                      <span className="mx-1.5">&middot;</span>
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
                    {ent.storage_object_key ? (
                      <MaterialReaderButton
                        materialId={ent.material_id}
                        title={ent.title}
                        watermarkText={watermark}
                      />
                    ) : (
                      <Badge tone="neutral">PDF pending upload</Badge>
                    )}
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
