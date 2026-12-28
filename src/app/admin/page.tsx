import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminDashboardPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Academy Overview"
      subtitle="Live operations console — batches, students, staff QR check-in with late flagging, enquiries, and settings."
      navItems={ADMIN_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Students', value: '—', note: 'Connect Supabase' },
          { label: 'Active Staff', value: '—', note: 'Connect Supabase' },
          { label: 'Default Batch Slot', value: '6–8 PM', note: 'Editable in Settings' },
          { label: 'Staff Late Cutoff', value: '18:10 IST', note: 'Editable in Settings' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5"
          >
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {card.label}
            </p>
            <p className="mt-2 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{card.note}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Phase 2 &amp; 3 Admin Routes Ready
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Use the sidebar to open <strong>Batches &amp; Timings</strong>,{' '}
          <strong>Students &amp; CSV</strong>, <strong>Staff QR Check-In</strong> (rotating HMAC QR
          with automatic late flagging), and <strong>Academy Settings</strong> (founder signatory,
          Ambattur address, cutoff time).
        </p>
      </section>
    </PortalShell>
  );
}
