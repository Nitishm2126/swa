import type { Metadata } from 'next';
import { MapPin, Phone } from 'lucide-react';
import { EnquiryForm } from '@/components/enquiry-form';
import { PublicShell } from '@/components/public-shell';
import { ACADEMY } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Contact & Admissions Enquiry',
};

export default function ContactPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-gold)]">
          Admissions &amp; Enquiries
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-4xl">
          Contact {ACADEMY.name}
        </h1>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_0.65fr]">
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              Send an enquiry
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Ask about batch availability, timings, or E-material access.
            </p>
            <div className="mt-6">
              <EnquiryForm />
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Visit or Call
              </h2>
              <div className="mt-4 space-y-3 text-sm text-[var(--text-secondary)]">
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
                  <Phone className="h-4 w-4 shrink-0 text-[var(--brand-blue)]" aria-hidden="true" />
                  <a
                    href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                    className="hover:underline"
                  >
                    {ACADEMY.phoneDisplay}
                  </a>
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-subtle)] p-6 text-xs leading-relaxed text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">Privacy notice</p>
              <p className="mt-1">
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
