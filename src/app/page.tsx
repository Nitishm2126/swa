import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { PublicShell } from '@/components/public-shell';
import {
  ACADEMY,
  COURSE_OFFERINGS,
  STARTER_MATERIALS,
  buildWhatsAppUrl,
  formatINRFromPaise,
} from '@/lib/constants';

export default function HomePage() {
  const enquiryWa = buildWhatsAppUrl(
    'Hi, I would like to enquire about tuition batches at Skill Wings Academy.',
  );

  return (
    <PublicShell>
      {/* Asymmetric Editorial Hero — paper canvas, crisp crest, no gradients or blobs */}
      <section className="border-b border-[var(--border-rule)] bg-[var(--bg-canvas)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.25fr_0.75fr] md:items-center md:py-20">
          <div>
            <p className="inline-flex items-center gap-2 border-l-2 border-[var(--brand-gold)] pl-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
              Ambattur, Chennai &middot; Est. Coaching for Matric &amp; CBSE
            </p>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.12] text-[var(--text-primary)] sm:text-5xl">
              Steady coaching, clear records, measurable progress.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
              {ACADEMY.name} teaches 7th to 12th standard students in disciplined small batches.
              Classroom attendance, test marks, school exam verification, and study materials all
              live in one simple platform for students, staff, and administration.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] dark:text-[#0d131c]"
              >
                Enquire for Admissions
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={enquiryWa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <MessageCircle className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
                WhatsApp Us
              </a>
            </div>
          </div>

          <aside className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-col items-center text-center">
              <BrandSeal size="lg" showWordmark={false} />
              <p className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                {ACADEMY.name}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.1em] text-[var(--brand-gold)]">
                {ACADEMY.motto}
              </p>
            </div>
            <dl className="mt-6 divide-y divide-[var(--border-rule)] border-t border-[var(--border-rule)] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--text-muted)]">Classes</dt>
                <dd className="font-mono-num font-medium text-[var(--text-primary)]">7th – 12th</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--text-muted)]">Boards</dt>
                <dd className="font-medium text-[var(--text-primary)]">Matric &amp; CBSE</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--text-muted)]">Location</dt>
                <dd className="font-medium text-[var(--text-primary)]">Ambattur, 600053</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--text-muted)]">Portal Access</dt>
                <dd>
                  <Link
                    href="/login"
                    className="font-medium text-[var(--brand-blue)] hover:underline"
                  >
                    Sign In &rarr;
                  </Link>
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      {/* Curriculum Ledger (hairline-ruled table style, not generic SaaS cards) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Academic Programs
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
              Batches &amp; Standards Offered
            </h2>
          </div>
          <Link
            href="/courses"
            className="text-sm font-semibold text-[var(--brand-blue)] hover:underline"
          >
            View full curriculum &rarr;
          </Link>
        </div>

        <div className="mt-4 divide-y divide-[var(--border-rule)] rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
          {COURSE_OFFERINGS.map((course) => (
            <div
              key={course.id}
              className="grid gap-3 px-5 py-4 sm:grid-cols-[170px_1fr_auto] sm:items-center"
            >
              <div>
                <p className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {course.gradeLabel}
                </p>
                <p className="font-mono-num text-xs text-[var(--brand-gold)]">
                  {course.boards.join(' · ')}
                </p>
              </div>
              <div>
                <p className="text-sm text-[var(--text-secondary)]">{course.note}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {course.subjects.join(', ')}
                </p>
              </div>
              <a
                href={buildWhatsAppUrl(
                  `Hi, I am interested in ${course.gradeLabel} (${course.boards.join('/')}) coaching at Skill Wings Academy. Please share batch details.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-md border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                Batch Details
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Operating Principles */}
      <section className="border-y border-[var(--border-rule)] bg-[var(--bg-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
            How the Academy Platform Works
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Built for daily classroom discipline
          </h2>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <article className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
              <ClipboardCheck className="h-5 w-5 text-[var(--brand-blue)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                Clear Attendance &amp; Marks
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Teachers record batch attendance in-app and publish tuition test marks with full
                audit history. School exam marks are verified before entering analytics.
              </p>
            </article>

            <article className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
              <BookOpen className="h-5 w-5 text-[var(--brand-blue)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                Protected Study Materials
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Formula sheets, question banks, and model papers open in a time-limited, watermarked
                view-only reader — never loose links or unverified file shares.
              </p>
            </article>

            <article className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
              <ShieldCheck className="h-5 w-5 text-[var(--brand-blue)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                Role-Scoped &amp; Minor-Safe
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Separate Admin, Staff, Student, and Buyer access enforced at the database layer. No
                open student signups, no unnecessary GPS tracking, and clear parental consent.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Featured E-Materials Preview */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Study Resources
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
              Revision Material Catalogue
            </h2>
          </div>
          <Link
            href="/materials"
            className="text-sm font-semibold text-[var(--brand-blue)] hover:underline"
          >
            Browse all materials &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STARTER_MATERIALS.map((item) => (
            <article
              key={item.id}
              className="flex flex-col rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                <span>
                  {item.grade ? `${item.grade}th` : 'All'} &middot; {item.board}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--brand-gold)]">
                  <LockKeyhole className="h-3 w-3" aria-hidden="true" />
                  View-only
                </span>
              </div>
              <h3 className="mt-3 font-display text-base font-semibold leading-snug text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.description}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-rule)] pt-3">
                <span className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">
                  {formatINRFromPaise(item.pricePaise)}
                </span>
                <a
                  href={buildWhatsAppUrl(
                    `Hi, I want to request access to "${item.title}" (${formatINRFromPaise(item.pricePaise)}). Please share payment details.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[var(--brand-blue)] hover:underline"
                >
                  Request on WhatsApp &rarr;
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
