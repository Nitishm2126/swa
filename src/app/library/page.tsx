import Link from 'next/link';
import { FolderLock, LockKeyhole, MessageCircle, ShieldCheck } from 'lucide-react';
import { ContentGuard } from '@/components/content-guard';
import { MaterialReaderButton } from '@/components/material-reader-button';
import { PortalShell, type PortalNavItem } from '@/components/portal-shell';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { requireRole } from '@/lib/auth/session';
import { buildWhatsAppUrl } from '@/lib/constants';
import { getDb } from '@/lib/db/d1';
import { buildForensicWatermark } from '@/lib/security/hmac';

const LIBRARY_NAV: PortalNavItem[] = [
  { label: 'My Materials', href: '/library', status: 'live', group: 'Library' },
];

interface LibraryEntitlementRow {
  id: string;
  material_id: string;
  status: string;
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
        `SELECT e.id, e.material_id, e.status, e.expires_at, m.title, m.description, m.page_count,
                m.preview_note, m.storage_object_key,
                s.name AS subject_name, c.name AS category_name
         FROM material_entitlements e
         JOIN materials m ON m.id = e.material_id
         LEFT JOIN subjects s ON s.id = m.subject_id
         LEFT JOIN material_categories c ON c.id = m.category_id
         WHERE e.profile_id = ?
         ORDER BY e.expires_at DESC`,
      )
      .bind(userId)
      .all<LibraryEntitlementRow>();
    entitlements = results ?? [];
  }

  const nowMs = Date.now();
  const activeItems = entitlements.filter(
    (e) => e.status === 'ACTIVE' && new Date(e.expires_at).getTime() > nowMs,
  );
  const pastItems = entitlements.filter(
    (e) => e.status !== 'ACTIVE' || new Date(e.expires_at).getTime() <= nowMs,
  );

  const supportWa = buildWhatsAppUrl(
    `Hi, I'm signed in as @${profile.username} in the Skill Wings Study Library and would like help accessing or purchasing E-materials.`,
  );

  const sidebarFooter = (
    <div className="space-y-3 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/75 p-3.5 text-xs">
      <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
        <LockKeyhole className="h-4 w-4 text-[var(--brand-gold)]" aria-hidden="true" />
        DRM Session Active
      </div>
      <p className="leading-relaxed text-[var(--text-secondary)]">
        Single-device lock &amp; session watermarking protect all E-materials.
      </p>
      <div className="flex flex-col gap-1.5 pt-1">
        <Link
          href="/materials"
          className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          Browse Storefront
        </Link>
        <a
          href={supportWa}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[var(--status-ok)] font-bold text-white hover:opacity-95"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          WhatsApp Support
        </a>
      </div>
    </div>
  );

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Protected Study Library"
      subtitle="View-only, watermarked study materials assigned to your account. Downloads are disabled."
      navItems={LIBRARY_NAV}
      sidebarFooter={sidebarFooter}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Entitlements"
          value={String(activeItems.length)}
          note="Ready inside protected reader"
          icon={FolderLock}
          tone="green"
        />
        <StatCard
          label="Expired / Past"
          value={String(pastItems.length)}
          note="Contact advisor to renew"
          icon={LockKeyhole}
          tone="gold"
        />
        <StatCard
          label="Session Mode"
          value="Single-Device"
          note="Watermarked view-only protection"
          icon={ShieldCheck}
          tone="blue"
        />
      </div>

      <ContentGuard watermarkText={watermark}>
        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3.5">
            <Badge tone="gold" dot mono>
              Protected Viewer Active
            </Badge>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              {activeItems.length} active &middot; {pastItems.length} expired/revoked
            </span>
          </div>

          {activeItems.length === 0 ? (
            <EmptyState
              icon={FolderLock}
              title="No active materials assigned yet"
              description="Once administration activates an E-material entitlement for your account, it will open inside this watermarked view-only reader until its configured expiry date."
              action={
                <Link
                  href="/materials"
                  className="btn-press inline-flex h-10 items-center rounded-lg bg-[var(--brand-crimson)] px-4 text-xs font-bold text-white"
                >
                  Browse E-Material Store
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {activeItems.map((ent) => (
                <article
                  key={ent.id}
                  className="surface-card surface-card-interactive flex flex-col rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] font-bold uppercase tracking-wide text-[var(--brand-gold)]">
                      {ent.category_name ?? 'Study Material'} &middot;{' '}
                      {ent.subject_name ?? 'General'}
                    </span>
                    <Badge tone="green" dot mono>
                      ACTIVE
                    </Badge>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-extrabold text-[var(--text-primary)]">
                    {ent.title}
                  </h2>
                  {ent.description && (
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {ent.description}
                    </p>
                  )}
                  {ent.preview_note && (
                    <p className="mt-3 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                      {ent.preview_note}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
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

          {pastItems.length > 0 && (
            <section className="space-y-3 border-t border-[var(--border-rule)] pt-5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Expired &amp; Revoked Purchases ({pastItems.length})
              </h2>
              <div className="divide-y divide-[var(--border-rule)] rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]">
                {pastItems.map((ent) => (
                  <div
                    key={ent.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <span className="font-semibold text-[var(--text-primary)]">{ent.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[var(--text-muted)]">
                        Ended{' '}
                        {new Date(ent.expires_at).toLocaleDateString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                        })}
                      </span>
                      <Badge tone="crimson" mono>
                        {ent.status === 'ACTIVE' ? 'EXPIRED' : ent.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </section>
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
