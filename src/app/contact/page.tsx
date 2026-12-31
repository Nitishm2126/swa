import type { Metadata } from 'next';
import { MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { EnquiryForm } from '@/components/enquiry-form';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY, buildWhatsAppUrl } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Contact & Admissions Enquiry',
};

export default function ContactPage() {
  const waHref = buildWhatsAppUrl(
    'Hi, I would like to enquire about admissions at Skill Wings Academy.',
  );

  return (
    <PublicShell>
      <section className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[#061124] text-white">
        <img
          src="/images/hero-library.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#050e1d]/96 via-[#081730]/86 to-[#091a36]/55"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#f6d586]">
            Admissions &amp; Enquiries
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
            Contact {ACADEMY.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-white/85">
            Speak directly with our Ambattur centre about 7th–12th Matric &amp; CBSE batch timings,
            fee structure, or study material access.
          </p>
        </div>
      </section>

      <div className="bg-dot-grid mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
          <section className="surface-card rounded-2xl p-7 sm:p-9">
            <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
              Request a callback
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Fill in student details below and we will get back to you promptly.
            </p>
            <div className="mt-6">
              <EnquiryForm />
            </div>
          </section>

          <aside className="space-y-4">
            <div className="surface-card rounded-2xl p-6">
              <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                Visit, Call, or Message
              </h2>
              <div className="mt-4 space-y-4 text-sm text-[var(--text-secondary)]">
                <p className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-crimson)]"
                    aria-hidden="true"
                  />
                  <span>
                    {ACADEMY.addressLine1}
                    <br />
                    {ACADEMY.addressLine2}
                  </span>
                </p>
                <p className="flex items-center gap-2.5 font-mono-num">
                  <Phone
                    className="h-4 w-4 shrink-0 text-[var(--brand-blue)] dark:text-[#93c5fd]"
                    aria-hidden="true"
                  />
                  <a
                    href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                    className="font-semibold text-[var(--text-primary)] hover:underline"
                  >
                    {ACADEMY.phoneDisplay}
                  </a>
                </p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--status-ok)] px-4 text-sm font-bold text-white shadow-xs hover:opacity-95"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Message on WhatsApp
                </a>
              </div>
            </div>

            <div className="surface-card rounded-2xl border-l-4 border-l-[var(--brand-blue)] p-5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <p className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--brand-blue)] dark:text-[#93c5fd]" />
                DPDP Minor-Safe Privacy Notice
              </p>
              <p className="mt-1.5">
                Enquiry contact details are used solely to respond to admissions or study-material
                requests. Student portal accounts are created only by administration with guardian
                consent for minors.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </PublicShell>
  );
}
