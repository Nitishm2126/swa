import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  IndianRupee,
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
      {/* Hero — Architectural EdTech Stage + High-Contrast Conversion Card */}
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#061124]">
        <img
          src="/images/modern-library.jpg"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#050e1d]/96 via-[#081730]/86 to-[#091a36]/58"
        />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-14 lg:py-20">
          <div className="animate-hero-reveal text-white">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#f6d586] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Ambattur, Chennai &middot; Matric &amp; CBSE
            </span>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Build strong fundamentals.{' '}
              <span className="font-serif-accent block font-semibold italic text-[#ff5b76] sm:inline">
                Excel in every exam.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/82 sm:text-lg">
              Focused small-batch tuition for{' '}
              <strong className="font-semibold text-white">7th to 12th standard</strong> learners —
              combining daily attendance tracking, verified school marks, timed online quizzes, and
              watermarked study notes in one platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/courses"
                className="btn-press inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-6 text-sm font-bold text-white shadow-lg shadow-black/25 hover:bg-[var(--brand-crimson-hover)]"
              >
                Explore Programs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={enquiryWa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press inline-flex h-12 items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20"
              >
                <MessageCircle className="h-4 w-4 text-[#6ee7b7]" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            </div>

            {/* Clean Non-Wrapping Key Facts Strip */}
            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 sm:max-w-lg">
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Grades
                </dt>
                <dd className="mt-1 font-mono-num text-lg font-bold whitespace-nowrap text-white sm:text-2xl">
                  7th–12th
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Boards
                </dt>
                <dd className="mt-1 font-display text-lg font-extrabold whitespace-nowrap text-[#f6d586] sm:text-2xl">
                  Matric &amp; CBSE
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Evening Slot
                </dt>
                <dd className="mt-1 font-mono-num text-lg font-bold whitespace-nowrap text-white sm:text-2xl">
                  6–8 PM
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Quick Counselling Card */}
          <aside className="surface-card rounded-2xl p-6 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-[var(--border-rule)] pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
                  Free Counselling
                </span>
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

      {/* Capability Strip */}
      <section className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-7 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {[
            {
              icon: Users,
              title: 'Small Focused Cohorts',
              sub: 'Separate Matric & CBSE pacing',
              tone: 'bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] dark:text-[#93c5fd]',
            },
            {
              icon: QrCode,
              title: 'QR Staff + Live Rosters',
              sub: 'Daily transparent attendance log',
              tone: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
            },
            {
              icon: ClipboardCheck,
              title: 'Verified Exam Tracking',
              sub: 'Tuition tests + school proofs',
              tone: 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]',
            },
            {
              icon: LockKeyhole,
              title: 'Protected E-Materials',
              sub: 'Watermarked view-only library',
              tone: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]',
            },
          ].map(({ icon: Icon, title, sub, tone }) => (
            <div
              key={title}
              className="flex items-center gap-3.5 rounded-xl border border-[var(--border-rule)]/70 bg-[var(--bg-canvas)]/55 px-4 py-3"
            >
              <span
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--text-primary)]">{title}</p>
                <p className="text-xs text-[var(--text-secondary)]">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bento Learning Platform Experience */}
      <section className="bg-dot-grid border-b border-[var(--border-rule)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-blue)] dark:text-[#93c5fd]">
              The Skill Wings Advantage
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              An integrated classroom &amp; home study ecosystem
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Built like a modern EdTech platform so students, teachers, and parents share one
              honest academic record from day one.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {/* Editorial Spotlight Photo Tile */}
            <article className="surface-card relative overflow-hidden rounded-3xl lg:col-span-5 lg:row-span-2">
              <img
                src="/images/study-desk.jpg"
                alt="Focused study session at desk with open notebooks"
                className="h-72 w-full object-cover lg:h-full"
                loading="lazy"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#061124]/95 via-[#061124]/45 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono-num text-[10px] font-bold uppercase tracking-widest text-[#f6d586] backdrop-blur-xs">
                  Discipline &middot; Passion &middot; Hard Work
                </span>
                <h3 className="mt-3 font-display text-2xl font-extrabold leading-snug">
                  Every chapter, test mark &amp; revision sheet stays organized.
                </h3>
                <p className="mt-2 text-sm text-white/80">
                  Founded by {ACADEMY.founder} in Ambattur, mentoring 7th–12th students with clear
                  weekly accountability.
                </p>
                <Link
                  href="/about"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#f6d586] hover:underline"
                >
                  Read our methodology <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* 4 Modular Feature Bento Tiles */}
            <article className="surface-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--status-ok-soft)] text-[var(--status-ok)]">
                    <QrCode className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                    ATTENDANCE
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-[var(--text-primary)]">
                  Rotating QR &amp; Roster Discipline
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  Faculty check in via rotating 15-second desk QR tokens and record student batch
                  attendance with clear audit trails.
                </p>
              </div>
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-[var(--status-ok)]" aria-hidden="true" />
                <span className="font-semibold text-[var(--text-primary)]">
                  One-tap Present / Absent / Late logs
                </span>
              </div>
            </article>

            <article className="surface-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                    ASSESSMENT
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-[var(--text-primary)]">
                  Timed MCQ Quizzes
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  Server-timed chapter quizzes with autosave and configurable answer-key reveal.
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono-num text-xs">
                <span className="text-[var(--text-muted)]">Reveal policy</span>
                <span className="font-bold text-[var(--brand-crimson)]">AFTER_DEADLINE</span>
              </div>
            </article>

            <article className="surface-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]">
                    <Award className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                    MARKS
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-[var(--text-primary)]">
                  School &amp; Tuition Marks
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  Students upload school marks with proof; teachers verify scores alongside
                  anonymized batch ranks.
                </p>
              </div>
            </article>

            <article className="surface-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] dark:text-[#93c5fd]">
                    <IndianRupee className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                    LIBRARY &amp; FEES
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-[var(--text-primary)]">
                  Watermarked Notes &amp; Honest Fee Receipts
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  Study notes open inside a protected time-windowed reader, while tuition payments
                  issue immutable sequential non-GST receipts.
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono-num text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--brand-gold)]" aria-hidden="true" />
                  Non-GST FY Receipt
                </span>
                <span className="font-bold text-[var(--text-primary)]">SWA/FY/NNNN</span>
              </div>
            </article>
          </div>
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
          >
            Filter all programs
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {COURSE_OFFERINGS.map((course) => (
            <article
              key={course.id}
              className="surface-card surface-card-interactive flex flex-col overflow-hidden rounded-2xl"
            >
              <div className="h-1 bg-[var(--brand-blue)]" />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md border border-[var(--brand-gold)]/25 bg-[var(--brand-gold-soft)] px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[var(--brand-gold)]">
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

                <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-[var(--border-rule)] pt-4">
                  <Link
                    href="/contact"
                    className="btn-press inline-flex h-10 items-center justify-center rounded-lg border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Enquire
                  </Link>
                  <a
                    href={buildWhatsAppUrl(
                      `Hi, I am interested in ${course.gradeLabel} (${course.boards.join('/')}) coaching at Skill Wings Academy. Please share timings and fees.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-press inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-crimson)] text-xs font-bold text-white hover:bg-[var(--brand-crimson-hover)]"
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

      {/* Faculty & Academic Standards */}
      <section className="border-y border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-crimson)]">
              Mentorship &amp; Rigour
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              Led by dedicated subject mentors in Ambattur
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Every cohort is mentored from daily homework checks through pre-board paper reviews,
              keeping families connected through verified portal records.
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
                  'Structured timed papers and MCQ quizzes with answer-key walkthroughs and teacher-verified school mark tracking.',
              },
              {
                badge: 'Cohort Focus',
                title: 'Separate Board Tracks',
                detail:
                  'Dedicated 9th–10th CBSE, 9th–10th Matric, 11th–12th Matric, and 7th–8th Maths foundation batches.',
              },
            ].map((card) => (
              <article
                key={card.title}
                className="rounded-2xl border border-[var(--border-rule)] border-l-4 border-l-[var(--brand-gold)] bg-[var(--bg-canvas)] p-6"
              >
                <span className="inline-block rounded-md bg-[var(--brand-gold-soft)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--brand-gold)]">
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
              Protected Digital Store
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              Revision notes &amp; question banks
            </h2>
          </div>
          <Link
            href="/materials"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
          >
            Browse full catalogue
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredMaterials.map((item) => (
            <article
              key={item.id}
              className="surface-card surface-card-interactive flex flex-col rounded-2xl p-5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                <span className="font-mono-num">
                  {item.grade ? `${item.grade}th` : 'All'} &middot; {item.board}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--brand-gold)]/25 bg-[var(--brand-gold-soft)] px-2 py-0.5 text-[10px] text-[var(--brand-gold)]">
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
                  {item.isFree ? 'Request free' : 'Buy on WhatsApp'} &rarr;
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Dark Navy Full-Bleed Bookshelf Conversion Band */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#061124] px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16">
          <img
            src="/images/hero-library.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
            loading="lazy"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#050e1d]/96 via-[#0a1b34]/88 to-[#0b1f3b]/65"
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
                  <CheckCircle2 className="h-4 w-4 text-[#6ee7b7]" aria-hidden="true" />
                  Separate Matric &amp; CBSE tracks
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#6ee7b7]" aria-hidden="true" />
                  Non-GST sequential fee receipts
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#6ee7b7]" aria-hidden="true" />
                  Minor-safe DPDP consent flow
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-3 lg:flex-col">
              <Link
                href="/contact"
                className="btn-press inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--brand-crimson)] px-6 text-sm font-bold text-white shadow-lg shadow-black/20 hover:bg-[var(--brand-crimson-hover)]"
              >
                Book Free Counselling
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="btn-press inline-flex h-12 items-center justify-center rounded-lg border border-white/25 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/20"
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
