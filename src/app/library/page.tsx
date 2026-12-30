import { ContentGuard } from '@/components/content-guard';
import { MaterialReaderButton } from '@/components/material-reader-button';
import { PortalShell, type PortalNavItem } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';
import { buildForensicWatermark } from '@/lib/security/hmac';

const LIBRARY_NAV: PortalNavItem[] = [{ label: 'My Materials', href: '/library', status: 'live' }];

interface LibraryEntitlementRow {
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

export default async function BuyerLibraryPage() {
  const { userId, profile } = await requireRole(['BUYER', 'STUDENT', 'ADMIN']);
  const watermark = buildForensicWatermark(profile.full_name, profile.username);
  const db = getDb();

  let entitlements: LibraryEntitlementRow[] = [];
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
      .all<LibraryEntitlementRow>();
    entitlements = results ?? [];
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Protected Study Library"
      subtitle="View-only, watermarked study materials assigned to your account. Downloads are disabled."
      navItems={LIBRARY_NAV}
    >
      <ContentGuard watermarkText={watermark}>
        <div className="space-y-4 p-6 sm:p-8">
          <p className="font-mono-num text-xs uppercase tracking-[0.08em] text-[var(--brand-gold)]">
            Protected Viewer Active
          </p>
          {entitlements.length === 0 ? (
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                No active materials assigned yet
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
                Once administration activates an E-material entitlement for your account, it will
                open inside this watermarked view-only reader until its configured expiry date.
              </p>
            </div>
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
            Downloads and printing are disabled and your watermark is stamped across every session.
            Web browsers cannot guarantee blocking OS-level screenshots or a second phone camera.
          </p>
        </div>
      </ContentGuard>
    </PortalShell>
  );
}
