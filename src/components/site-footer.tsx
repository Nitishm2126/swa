import Link from 'next/link';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { ACADEMY, buildWhatsAppUrl } from '@/lib/constants';
import { BrandSeal } from './brand-seal';

export function SiteFooter() {
  const waHref = buildWhatsAppUrl('Hi, I would like to know more about Skill Wings Academy.');

  return (
    <footer className="border-t border-white/10 bg-[var(--swa-navy)] text-white/80">
      <div className="swa-container grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <BrandSeal size="md" tone="inverse" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
            {ACADEMY.motto}. Structured tuition for 7th to 12th standard students in Matric &amp;
            CBSE tracks in Ambattur, Chennai.
          </p>

          <div className="mt-5 space-y-2.5 text-sm text-white/85">
            <p className="inline-flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--swa-saffron)]"
                aria-hidden="true"
              />
              <span>
                {ACADEMY.addressLine1}, {ACADEMY.addressLine2}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-mono-num text-sm text-white hover:underline"
              >
                <Phone className="h-4 w-4 text-[var(--swa-saffron)]" aria-hidden="true" />
                {ACADEMY.phoneDisplay}
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--swa-whatsapp)] hover:underline"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp
              </a>
            </div>
          </div>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-white/60">
            Programs
          </h3>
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
                E-Material Catalogue
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white">
                Portal Sign In
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-white/60">
            Academy &amp; Legal
          </h3>
          <ul className="mt-4 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
            <li>
              <Link href="/about" className="hover:text-white">
                About
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className="hover:text-white">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/legal/privacy" className="hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/legal/refunds" className="hover:text-white">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/legal/delivery" className="hover:text-white">
                Digital Delivery
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        <div className="swa-container">
          &copy; {new Date().getFullYear()} {ACADEMY.name}, Ambattur, Chennai. Founded by{' '}
          {ACADEMY.founder}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
