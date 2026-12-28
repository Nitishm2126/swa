import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Privacy Policy & Minor Data Notice',
};

export default function PrivacyPage() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl space-y-6 px-4 py-14 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-6">
        <header className="border-b border-[var(--border-rule)] pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
            DPDP Act 2023 Notice
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)]">
            Privacy Policy &amp; Minor Data Protection
          </h1>
          <p className="mt-1 font-mono-num text-xs text-[var(--text-muted)]">
            Last updated: 28 Dec 2026
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            1. Data We Collect
          </h2>
          <p>
            We collect only the academic and contact details needed to operate tuition services:
            student name, admission number, class, board, username, parent/guardian name and phone,
            optional email, attendance records, test/school marks, quiz submissions, fee records,
            and study-material viewing logs.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            2. Minor Students &amp; Parental Consent
          </h2>
          <p>
            Because students in 7th to 12th standard are generally minors, accounts are created only
            by academy administration with recorded parent/guardian consent. We do{' '}
            <strong className="text-[var(--text-primary)]">not</strong> collect GPS location,
            biometric data, or advertising trackers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            3. Access Boundaries
          </h2>
          <p>
            Database-level Row-Level Security (RLS) restricts students to their own records and
            staff to their assigned batches only. Batch comparisons show anonymized averages or rank
            only — never peers&apos; names or individual scores.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            4. Retention, Deletion &amp; Grievance Contact
          </h2>
          <p>
            Parents or guardians may request correction or deletion of non-statutory personal data
            by contacting {ACADEMY.founder} at {ACADEMY.phoneDisplay} ({ACADEMY.addressLine1},{' '}
            {ACADEMY.addressLine2}). Accounts are soft-deactivated on exit; statutory financial
            receipts are archived as required.
          </p>
        </section>
      </article>
    </PublicShell>
  );
}
