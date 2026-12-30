import { ContentGuard } from '@/components/content-guard';
import { MaterialReaderButton } from '@/components/material-reader-button';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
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
                    {ent.category_name ?? 'Study Material'} &middot; {ent.subject_name ?? 'General'}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-[var(--text-primary)]">
                    {ent.title}
                  </h2>
                  {ent.description && (
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{ent.description}</p>
                  )}
                  {ent.preview_note && (
                    <p className="mt-2 rounded bg-[var(--bg-subtle)] p-2.5 text-xs text-[var(--text-secondary)]">
                      {ent.preview_note}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-3">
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
                      <span className="rounded bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                        PDF pending upload
                      </span>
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
