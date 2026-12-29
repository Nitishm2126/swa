import Link from 'next/link';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { ACADEMY, buildWhatsAppUrl } from '@/lib/constants';
import { BrandSeal } from './brand-seal';

export function SiteFooter() {
  const waHref = buildWhatsAppUrl('Hi, I would like to know more about Skill Wings Academy.');

  return (
    <footer className="bg-[var(--bg-navy)] text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <BrandSeal size="md" tone="inverse" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
            {ACADEMY.motto}. Focused tuition for 7th to 12th standard students in Matric &amp; CBSE
            tracks — powered by live attendance, verified progress tracking, and protected digital
            study materials.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 text-sm text-white/80">
            <span className="inline-flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#f3cf7a]" aria-hidden="true" />
              <span>
                {ACADEMY.addressLine1}, {ACADEMY.addressLine2}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-mono-num text-sm text-white hover:underline"
              >
                <Phone className="h-4 w-4 text-[#f3cf7a]" aria-hidden="true" />
                {ACADEMY.phoneDisplay}
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7fe3af] hover:underline"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp Advisor
              </a>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white/50">Programs</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/courses" className="hover:text-white">
                7th–8th Maths Foundation
              </Link>
            </li>
            <li>
              <Link href="/courses" className="hover:text-white">
                9th–10th Matric &amp; CBSE
              </Link>
            </li>
            <li>
              <Link href="/courses" className="hover:text-white">
                11th–12th Matric Track
              </Link>
            </li>
            <li>
              <Link href="/materials" className="hover:text-white">
                E-Material Library
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white">
                Student / Staff Portal
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white/50">
            Academy &amp; Legal
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/about" className="hover:text-white">
                About &amp; Methodology
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white">
                Admissions Enquiry
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className="hover:text-white">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/legal/privacy" className="hover:text-white">
                Privacy &amp; Minor Data
              </Link>
            </li>
            <li>
              <Link href="/legal/refunds" className="hover:text-white">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/legal/delivery" className="hover:text-white">
                Digital Delivery Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/50 sm:px-6">
        &copy; {new Date().getFullYear()} {ACADEMY.name}, Ambattur, Chennai. All rights reserved.
      </div>
    </footer>
  );
}
