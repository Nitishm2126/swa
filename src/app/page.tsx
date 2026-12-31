import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  LockKeyhole,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BrandSeal } from '@/components/brand-seal';
import { EnquiryForm } from '@/components/enquiry-form';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY, COURSE_OFFERINGS, buildWhatsAppUrl, formatINRFromPaise } from '@/lib/constants';
import { getPublicMaterials } from '@/lib/db/public-materials';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { items: publicMaterials } = await getPublicMaterials();
  const featuredMaterials = publicMaterials.slice(0, 4);
  const enquiryWa = buildWhatsAppUrl(
    'Hi, I would like to enquire about tuition batches at Skill Wings Academy.',
  );

  return (
    <PublicShell>
      {/* Hero — Full-bleed Editorial Library Backdrop + High-Contrast Conversion Card */}
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#081529]">
        <img
          src="/images/modern-library.jpg"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#071324]/95 via-[#0b1f3b]/85 to-[#0b1f3b]/55"
        />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-14 lg:py-20">
          <div className="text-white">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.08em] text-[#f6d586] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Ambattur&apos;s Structured Coaching &middot; Matric &amp; CBSE
            </span>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Build strong fundamentals.{' '}
              <span className="text-[#ff526c]">Excel in every exam.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Focused small-batch tuition for{' '}
              <strong className="text-white">7th to 12th standard</strong> students — backed by live
              attendance, verified school marks, online MCQ quizzes, and watermarked study notes in
              one platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/courses"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-6 text-sm font-bold text-white shadow-lg shadow-black/25 transition-colors hover:bg-[var(--brand-crimson-hover)]"
              >
                Explore Programs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={enquiryWa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <MessageCircle className="h-4 w-4 text-[#7fe3af]" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            </div>

            {/* Key Stats Strip */}
            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 sm:max-w-lg">
              <div>
                <dt className="text-xs font-medium text-white/65">Grades Covered</dt>
                <dd className="mt-1 font-mono-num text-xl font-bold text-white sm:text-2xl">
                  7th–12th
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-white/65">Boards</dt>
                <dd className="mt-1 font-display text-xl font-extrabold text-[#f6d586] sm:text-2xl">
                  Matric &amp; CBSE
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-white/65">Evening Batch</dt>
                <dd className="mt-1 font-mono-num text-xl font-bold text-white sm:text-2xl">
                  6–8 PM
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Quick Counselling Card (Live D1 EnquiryForm) */}
          <aside className="surface-card rounded-2xl p-6 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-[var(--border-rule)] pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-gold)]">
                  Free Counselling
                </p>
                <h2 className="mt-0.5 font-display text-xl font-extrabold text-[var(--text-primary)]">
                  Book a batch callback
                </h2>
              </div>
              <BrandSeal size="sm" showWordmark={false} />
            </div>
            <EnquiryForm />
          </aside>
        </div>
      </section>

      {/* Trust Strip — 4 Clear Pillars */}
      <section className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {[
            {
              icon: Users,
              title: 'Small Focused Batches',
              sub: 'Direct teacher attention per student',
            },
            {
              icon: QrCode,
              title: 'QR Staff + Live Rosters',
              sub: 'Daily transparent attendance history',
            },
            {
              icon: ClipboardCheck,
              title: 'Verified Exam Tracking',
              sub: 'Tuition tests + school mark checks',
            },
            {
              icon: LockKeyhole,
              title: 'Protected E-Materials',
              sub: 'Watermarked view-only study library',
            },
          ].map(({ icon: Icon, title, sub }) => (
            <div key={title} className="flex items-start gap-3 rounded-xl px-2 py-1">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{title}</p>
                <p className="text-xs text-[var(--text-secondary)]">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Programs Grid — Modular EdTech Cards */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-crimson)]">
              Academic Programs
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              Explore batches built for your board
            </h2>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1 text-sm font-bold text-[var(--brand-blue)] hover:underline"
          >
            View all programs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {COURSE_OFFERINGS.map((course) => (
            <article
              key={course.id}
              className="surface-card surface-card-interactive flex flex-col overflow-hidden rounded-2xl"
            >
              <div className="h-1.5 bg-[var(--brand-blue)]" />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[var(--brand-gold-soft)] px-2.5 py-1 font-mono-num text-[11px] font-bold text-[var(--brand-gold)]">
                    {course.boards.join(' · ')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-[var(--text-muted)]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {course.batchHint}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-xl font-extrabold text-[var(--text-primary)]">
                  {course.gradeLabel}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {course.note}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {course.subjects.map((subject) => (
                    <span
                      key={subject}
                      className="rounded-md border border-[var(--border-rule)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]"
                    >
                      {subject}
                    </span>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-2 border-t border-[var(--border-rule)] pt-4">
                  <Link
                    href="/contact"
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Enquire
                  </Link>
                  <a
                    href={buildWhatsAppUrl(
                      `Hi, I am interested in ${course.gradeLabel} (${course.boards.join('/')}) coaching at Skill Wings Academy. Please share timings and fees.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-[var(--brand-crimson)] text-xs font-bold text-white hover:bg-[var(--brand-crimson-hover)]"
                  >
                    WhatsApp
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How Skill Wings Works — Editorial Photo Spotlight + 3 Steps */}
      <section className="border-y border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14">
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border-rule)] shadow-lg">
            <img
              src="/images/study-desk.jpg"
              alt="Focused study session at desk with open notebooks"
              className="aspect-[4/3] h-full w-full object-cover"
              loading="lazy"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#081529]/85 via-[#081529]/15 to-transparent"
            />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <p className="font-mono-num text-[11px] font-bold uppercase tracking-[0.12em] text-[#f6d586]">
                Discipline &middot; Passion &middot; Hard Work
              </p>
              <p className="mt-1 font-display text-xl font-extrabold leading-snug">
                Every lesson, test score &amp; revision sheet tracked cleanly.
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
              The Skill Wings Advantage
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              One structured platform for classroom &amp; home study
            </h2>

            <div className="mt-8 space-y-4">
              {[
                {
                  step: '01',
                  icon: QrCode,
                  title: 'Daily Discipline & Attendance',
                  desc: 'Teachers check in via the rotating academy desk QR and mark student rosters in-app. Parents and students get clean, read-only attendance history.',
                },
                {
                  step: '02',
                  icon: ClipboardCheck,
                  title: 'Regular Tests & Verified Marks',
                  desc: 'Tuition test scores and server-timed MCQ quizzes live beside teacher-verified school marks with anonymized batch averages.',
                },
                {
                  step: '03',
                  icon: BookOpen,
                  title: 'Watermarked Study Library',
                  desc: 'Formula sheets, model papers, and question banks stay inside a time-limited, view-only reader — never loose downloads.',
                },
              ].map(({ step, icon: Icon, title, desc }) => (
                <article
                  key={step}
                  className="flex gap-4 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-canvas)] p-5"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-blue)] text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-[var(--brand-crimson)]">
                        {step}
                      </span>
                      <h3 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                        {title}
                      </h3>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {desc}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Faculty & Results Standards Spotlight */}
      <section className="border-y border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-crimson)]">
              Faculty &amp; Outcomes
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              Led by dedicated subject mentors in Ambattur
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Every cohort is mentored closely from daily homework checks to pre-board paper
              reviews, keeping parents informed through transparent, verified records.
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              {
                badge: 'Founder & Lead Mentor',
                title: ACADEMY.founder,
                detail:
                  'Guides curriculum pacing, weekly test schedules, and individual doubt-clearing sessions across Matric and CBSE batches.',
              },
              {
                badge: 'Assessment Discipline',
                title: 'Weekly Chapter Tests',
                detail:
                  'Structured timed papers and MCQ quizzes with answer-key walkthroughs and verified school-mark tracking.',
              },
              {
                badge: 'Batch Focus',
                title: 'Separate Board Tracks',
                detail:
                  'Dedicated 9th–10th CBSE, 9th–10th Matric, 11th–12th Matric, and 7th–8th Maths foundation cohorts.',
              },
            ].map((card) => (
              <article
                key={card.title}
                className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-canvas)] p-6"
              >
                <span className="inline-block rounded-md bg-[var(--brand-gold-soft)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[var(--brand-gold)]">
                  {card.badge}
                </span>
                <h3 className="mt-3 font-display text-xl font-extrabold text-[var(--text-primary)]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {card.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Featured E-Materials Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
              Digital Store
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              Revision notes &amp; question banks
            </h2>
          </div>
          <Link
            href="/materials"
            className="inline-flex items-center gap-1 text-sm font-bold text-[var(--brand-blue)] hover:underline"
          >
            Browse full catalogue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredMaterials.map((item) => (
            <article
              key={item.id}
              className="surface-card surface-card-interactive flex flex-col rounded-2xl p-5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                <span>
                  {item.grade ? `${item.grade}th` : 'All'} &middot; {item.board}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[var(--brand-gold-soft)] px-2 py-0.5 text-[10px] text-[var(--brand-gold)]">
                  <LockKeyhole className="h-3 w-3" aria-hidden="true" />
                  View-only
                </span>
              </div>

              <h3 className="mt-3 font-display text-base font-extrabold leading-snug text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.description}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-rule)] pt-3.5">
                <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                  {formatINRFromPaise(item.pricePaise)}
                </span>
                <a
                  href={buildWhatsAppUrl(
                    `Hi, I want to request access to "${item.title}" (${formatINRFromPaise(item.pricePaise)}). Please share payment details.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-crimson)] hover:underline"
                >
                  Buy on WhatsApp &rarr;
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Dark Navy Full-Bleed Bookshelf Conversion Band */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#081529] px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16">
          <img
            src="/images/hero-library.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
            loading="lazy"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#071324]/95 via-[#0b1f3b]/88 to-[#0b1f3b]/65"
          />

          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_auto] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#f3cf7a]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Founded by {ACADEMY.founder} &middot; Ambattur, Chennai
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                Ready to start the 2026–27 academic year strong?
              </h2>
              <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#7fe3af]" aria-hidden="true" />
                  Separate Matric &amp; CBSE tracks
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#7fe3af]" aria-hidden="true" />
                  Non-GST sequential fee receipts
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#7fe3af]" aria-hidden="true" />
                  Minor-safe DPDP consent flow
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-3 lg:flex-col">
              <Link
                href="/contact"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-6 text-sm font-bold text-white shadow-lg shadow-black/20 transition-colors hover:bg-[var(--brand-crimson-hover)]"
              >
                Book Free Counselling
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-lg border border-white/30 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                Open Student / Staff Portal
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
