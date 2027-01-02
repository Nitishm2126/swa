import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, LockKeyhole, MessageCircle, Phone } from 'lucide-react';
import { EnquiryForm } from '@/components/enquiry-form';
import { PublicShell } from '@/components/public-shell';
import { Reveal } from '@/components/reveal';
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
      {/* Hero — Restrained Institutional Composition */}
      <section className="relative overflow-hidden bg-[var(--swa-navy)] text-white">
        <img
          src="/images/modern-library.jpg"
          alt="Quiet study library shelves representing focused learning at Skill Wings Academy"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0b1f3a]/95 via-[#0b1f3a]/88 to-[#0b1f3a]/70"
        />

        <div className="swa-container relative grid gap-10 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-14 lg:py-20">
          <div className="animate-hero-reveal">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--swa-saffron)]">
              Ambattur, Chennai &middot; Matriculation &amp; CBSE
            </p>

            <h1
              className="mt-4 font-display font-semibold leading-[1.12] text-white"
              style={{ fontSize: 'clamp(2.15rem, 4vw, 3.35rem)' }}
            >
              Structured coaching that builds lasting fundamentals.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-[17px]">
              Focused small-batch tuition for <strong className="text-white">7th to 12th</strong>{' '}
              standard students — combining regular classroom assessments, daily attendance records,
              and protected study materials for parents and learners.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/courses"
                className="btn-press inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-6 text-sm font-semibold text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
              >
                Explore Programs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={enquiryWa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--swa-whatsapp)] px-5 text-sm font-bold text-[#0b1f3a] hover:bg-[var(--swa-whatsapp-hover)]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-white/20 pt-6 sm:max-w-md">
              <div>
                <dt className="text-xs text-white/65">Classes</dt>
                <dd className="mt-1 font-mono-num text-lg font-semibold text-white sm:text-xl">
                  7th–12th
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/65">Boards</dt>
                <dd className="mt-1 text-lg font-semibold text-white sm:text-xl">
                  Matric &amp; CBSE
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/65">Evening Batch</dt>
                <dd className="mt-1 font-mono-num text-lg font-semibold text-white sm:text-xl">
                  6–8 PM
                </dd>
              </div>
            </dl>
          </div>

          <aside className="depth-stage">
            <div className="depth-card rounded-2xl border border-white/15 bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-xl sm:p-7">
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                Admissions Enquiry
              </h2>
              <p className="mt-1 mb-5 text-sm text-[var(--text-secondary)]">
                Ask about batch availability, evening timings, or fees.
              </p>
              <EnquiryForm />
            </div>
          </aside>
        </div>
      </section>

      {/* Academy Introduction & Three Pillars — Editorial Split (No Repeated Cards) */}
      <section className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)] py-16">
        <div className="swa-container grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-16">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
              About {ACADEMY.name}
            </p>
            <h2
              className="mt-2 font-display font-semibold text-[var(--text-primary)]"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)' }}
            >
              Calm, disciplined coaching built on consistency.
            </h2>
            <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Founded by <strong className="text-[var(--text-primary)]">{ACADEMY.founder}</strong>{' '}
              in Ambattur, Chennai, {ACADEMY.name} mentors students across separate Matriculation
              and CBSE tracks so each cohort follows its own school syllabus and exam pattern.
            </p>
            <div className="mt-6">
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-blue)] hover:underline"
              >
                Learn about our academy
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <div className="divide-y divide-[var(--border-rule)] border-y border-[var(--border-rule)]">
              {[
                {
                  num: '01',
                  title: 'Discipline',
                  desc: 'Daily attendance tracking, punctuality expectations, and structured revision plans.',
                },
                {
                  num: '02',
                  title: 'Passion',
                  desc: 'Clear concept explanations and individual doubt solving inside small batches.',
                },
                {
                  num: '03',
                  title: 'Hard Work',
                  desc: 'Regular chapter tests, timed practice quizzes, and verified school exam follow-up.',
                },
              ].map((pillar) => (
                <div key={pillar.num} className="flex gap-4 py-4">
                  <span className="font-mono-num text-sm font-semibold text-[var(--brand-blue)]">
                    {pillar.num}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">{pillar.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Academy Advantages — Asymmetric Editorial Photo + Clean List */}
      <section className="border-b border-[var(--border-rule)] bg-[var(--bg-canvas)] py-16">
        <div className="swa-container grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          <Reveal variant="image" className="lg:col-span-5">
            <img
              src="/images/study-desk.jpg"
              alt="Open notebooks and textbooks prepared for evening revision"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-xl border border-[var(--border-rule)] object-cover"
            />
          </Reveal>

          <Reveal delayMs={60} className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
              How We Work
            </p>
            <h2
              className="mt-2 font-display font-semibold text-[var(--text-primary)]"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)' }}
            >
              Clear academic tracking for parents and students.
            </h2>

            <ul className="mt-6 grid gap-5 sm:grid-cols-2">
              {[
                {
                  title: 'Separate Board Tracks',
                  desc: 'Dedicated cohorts for Matric and CBSE so lesson pacing matches school examinations.',
                },
                {
                  title: 'Transparent Attendance',
                  desc: 'Daily check-ins and session rosters keep parents informed with accurate read-only history.',
                },
                {
                  title: 'Verified Exam Records',
                  desc: 'Tuition test scores and online quizzes sit alongside teacher-verified school marks.',
                },
                {
                  title: 'Protected Study Materials',
                  desc: 'Notes and question banks open inside a time-limited, watermarked view-only reader.',
                },
              ].map((item) => (
                <li key={item.title} className="border-l-2 border-[var(--brand-blue)] pl-4">
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.desc}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Programs Preview — Balanced 2-Column Layout */}
      <section className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)] py-16">
        <div className="swa-container">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
                  Programs &amp; Batches
                </p>
                <h2
                  className="mt-2 font-display font-semibold text-[var(--text-primary)]"
                  style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)' }}
                >
                  Classes for 7th to 12th Standard
                </h2>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-blue)] hover:underline"
              >
                View and filter all programs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {COURSE_OFFERINGS.map((course, idx) => (
              <Reveal key={course.id} delayMs={Math.min(idx * 55, 220)}>
                <article className="surface-card surface-card-interactive flex h-full flex-col rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--brand-blue)]">
                      {course.boards.join(' · ')}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-num text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {course.batchHint}
                    </span>
                  </div>

                  <h3 className="mt-3 text-xl font-semibold text-[var(--text-primary)]">
                    {course.gradeLabel}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {course.note}
                  </p>

                  <p className="mt-4 text-xs text-[var(--text-secondary)]">
                    <strong className="font-semibold text-[var(--text-primary)]">Subjects:</strong>{' '}
                    {course.subjects.join(', ')}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[var(--border-rule)] pt-4">
                    <Link
                      href="/contact"
                      className="btn-press inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Enquire
                    </Link>
                    <a
                      href={buildWhatsAppUrl(
                        `Hi, I am interested in ${course.gradeLabel} (${course.boards.join('/')}) coaching at Skill Wings Academy. Please share timings and fees.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--swa-whatsapp)] px-4 text-sm font-bold text-[#0b1f3a] hover:bg-[var(--swa-whatsapp-hover)]"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      WhatsApp
                    </a>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Faculty / Founder Mentorship Band */}
      <section className="border-b border-[var(--border-rule)] bg-[var(--brand-blue-soft)] py-14">
        <div className="swa-container">
          <Reveal>
            <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
                  Leadership &amp; Mentorship
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
                  Guided directly by {ACADEMY.founder}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
                  Every batch at our Ambattur centre is supervised for curriculum pacing, weekly
                  chapter testing, and clear parent communication — backed by sequential non-GST fee
                  receipts and minor-safe privacy standards.
                </p>
              </div>
              <a
                href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                className="btn-press inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--swa-navy)] px-5 font-mono-num text-sm font-semibold text-white hover:bg-[var(--swa-navy-soft)]"
              >
                <Phone className="h-4 w-4 text-[var(--swa-saffron)]" aria-hidden="true" />
                {ACADEMY.phoneDisplay}
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* E-Material Preview */}
      <section className="bg-[var(--bg-canvas)] py-16">
        <div className="swa-container">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
                  Digital Study Resources
                </p>
                <h2
                  className="mt-2 font-display font-semibold text-[var(--text-primary)]"
                  style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)' }}
                >
                  E-Materials &amp; Question Banks
                </h2>
              </div>
              <Link
                href="/materials"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-blue)] hover:underline"
              >
                Browse full catalogue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {featuredMaterials.map((item, idx) => (
              <Reveal key={item.id} delayMs={Math.min(idx * 55, 165)}>
                <article className="surface-card flex h-full flex-col rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="font-mono-num font-medium">
                      {item.grade ? `${item.grade}th Std` : 'All Grades'} &middot; {item.board}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                      <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                      View-only, watermarked
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-lg font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
                    <span className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
                      {formatINRFromPaise(item.pricePaise)}
                    </span>
                    <a
                      href={buildWhatsAppUrl(
                        `Hi, I want to request access to "${item.title}" (${formatINRFromPaise(item.pricePaise)}). Please share payment details.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press inline-flex h-11 items-center gap-1.5 rounded-lg bg-[var(--swa-whatsapp)] px-4 text-sm font-bold text-[#0b1f3a] hover:bg-[var(--swa-whatsapp-hover)]"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {item.isFree ? 'Request Free Access' : 'Buy on WhatsApp'}
                    </a>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA Band */}
      <section className="bg-[var(--swa-navy)] py-14 text-white">
        <div className="swa-container">
          <Reveal>
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div>
                <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                  Admissions open for the 2026–27 academic year.
                </h2>
                <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--swa-saffron)]"
                      aria-hidden="true"
                    />
                    Separate Matric &amp; CBSE batches
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--swa-saffron)]"
                      aria-hidden="true"
                    />
                    Non-GST sequential fee receipts
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--swa-saffron)]"
                      aria-hidden="true"
                    />
                    Parent-consented student portal
                  </li>
                </ul>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="btn-press inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-6 text-sm font-semibold text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
                >
                  Contact Academy
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="btn-press inline-flex h-12 items-center rounded-lg border border-white/30 px-6 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Portal Sign In
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
