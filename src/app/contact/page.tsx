import type { Metadata } from 'next';
import { MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { EnquiryForm } from '@/components/enquiry-form';
import { PublicShell } from '@/components/public-shell';
import { Reveal } from '@/components/reveal';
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
      <section className="relative overflow-hidden bg-[var(--swa-navy)] text-white">
        <img
          src="/images/hero-library.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0b1f3a]/95 to-[#0b1f3a]/80"
        />
        <div className="swa-container relative py-14 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--swa-saffron)]">
            Admissions &amp; Enquiries
          </p>
          <h1
            className="mt-2 font-display font-semibold text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)' }}
          >
            Contact {ACADEMY.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-white/85">
            Speak directly with our Ambattur centre about 7th–12th Matric &amp; CBSE batch timings,
            fee structure, or study material access.
          </p>
        </div>
      </section>

      <div className="swa-container py-12">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
          <Reveal>
            <section className="surface-card rounded-2xl p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                Request a callback
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Fill in student details below and we will get back to you promptly.
              </p>
              <div className="mt-6">
                <EnquiryForm />
              </div>
            </section>
          </Reveal>

          <Reveal delayMs={60}>
            <aside className="space-y-4">
              <div className="surface-card rounded-2xl p-6">
                <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  Visit, Call, or Message
                </h2>
                <div className="mt-4 space-y-4 text-sm text-[var(--text-secondary)]">
                  <p className="flex items-start gap-2.5">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-blue)]"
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
                      className="h-4 w-4 shrink-0 text-[var(--brand-blue)]"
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
                    className="btn-press inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--swa-whatsapp)] px-4 text-sm font-bold text-[#0b1f3a] hover:bg-[var(--swa-whatsapp-hover)]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Message on WhatsApp
                  </a>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-rule)] border-l-4 border-l-[var(--brand-blue)] bg-[var(--bg-surface)] p-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden="true" />
                  Privacy notice
                </p>
                <p className="mt-1.5">
                  Enquiry contact details are used solely to respond to admissions or study-material
                  requests. Student portal accounts are created only by administration with guardian
                  consent for minors.
                </p>
              </div>
            </aside>
          </Reveal>
        </div>
      </div>
    </PublicShell>
  );
}
