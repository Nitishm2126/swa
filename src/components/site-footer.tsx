import Link from 'next/link';
import { ArrowUpRight, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ACADEMY, buildWhatsAppUrl } from '@/lib/constants';
import { BrandSeal } from './brand-seal';

export function SiteFooter() {
  const waHref = buildWhatsAppUrl('Hi, I would like to know more about Skill Wings Academy.');

  return (
    <footer className="border-t border-white/10 bg-[var(--bg-navy)] text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-6">
          <BrandSeal size="md" tone="inverse" />
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
            {ACADEMY.motto}. Structured small-batch coaching for 7th to 12th standard Matric &amp;
            CBSE learners — combining transparent attendance, verified marks, timed online quizzes,
            and watermarked digital study materials.
          </p>

          <div className="mt-6 space-y-2.5 text-sm text-white/80">
            <p className="inline-flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#f3cf7a]" aria-hidden="true" />
              <span>
                {ACADEMY.addressLine1}, {ACADEMY.addressLine2}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1.5">
              <a
                href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono-num text-xs font-medium text-white transition-colors hover:bg-white/10"
              >
                <Phone className="h-3.5 w-3.5 text-[#f3cf7a]" aria-hidden="true" />
                {ACADEMY.phoneDisplay}
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#34d399]/30 bg-[#34d399]/10 px-3 py-1.5 text-xs font-semibold text-[#6ee7b7] transition-colors hover:bg-[#34d399]/20"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp Advisor
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">
            Programs &amp; Portal
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/courses" className="transition-colors hover:text-white">
                7th–8th Maths Foundation
              </Link>
            </li>
            <li>
              <Link href="/courses" className="transition-colors hover:text-white">
                9th–10th Matric &amp; CBSE
              </Link>
            </li>
            <li>
              <Link href="/courses" className="transition-colors hover:text-white">
                11th–12th Matric Track
              </Link>
            </li>
            <li>
              <Link href="/materials" className="transition-colors hover:text-white">
                E-Material Catalogue
              </Link>
            </li>
            <li>
              <Link href="/login" className="transition-colors hover:text-white">
                Student / Staff / Buyer Portal
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">
            Academy &amp; Policies
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/about" className="transition-colors hover:text-white">
                About &amp; Methodology
              </Link>
            </li>
            <li>
              <Link href="/contact" className="transition-colors hover:text-white">
                Admissions Enquiry
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className="transition-colors hover:text-white">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/legal/privacy" className="transition-colors hover:text-white">
                Privacy &amp; Minor Data
              </Link>
            </li>
            <li>
              <Link href="/legal/refunds" className="transition-colors hover:text-white">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/legal/delivery" className="transition-colors hover:text-white">
                Digital Delivery Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/55 sm:px-6">
        &copy; {new Date().getFullYear()} {ACADEMY.name}, Ambattur, Chennai. Founded by{' '}
        {ACADEMY.founder}. All rights reserved.
      </div>
    </footer>
  );
}
