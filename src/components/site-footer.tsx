import Link from 'next/link';
import { MapPin, Phone } from 'lucide-react';
import { ACADEMY } from '@/lib/constants';
import { BrandSeal } from './brand-seal';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[var(--border-rule)] bg-[var(--bg-surface)]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <BrandSeal size="md" />
          <p className="mt-4 max-w-sm text-sm text-[var(--text-secondary)]">
            {ACADEMY.motto}. Structured tuition for 7th to 12th standard students in Matric and CBSE
            boards — built on regular testing, attentive teaching, and steady progress.
          </p>
          <div className="mt-4 flex flex-col gap-2 text-sm text-[var(--text-secondary)]">
            <span className="inline-flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-blue)]"
                aria-hidden="true"
              />
              <span>
                {ACADEMY.addressLine1}, {ACADEMY.addressLine2}
              </span>
            </span>
            <span className="inline-flex items-center gap-2 font-mono-num">
              <Phone className="h-4 w-4 shrink-0 text-[var(--brand-blue)]" aria-hidden="true" />
              <a
                href={`tel:${ACADEMY.phoneDisplay.replace(/\s+/g, '')}`}
                className="hover:underline"
              >
                {ACADEMY.phoneDisplay}
              </a>
            </span>
          </div>
        </div>

        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Academy
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
            <li>
              <Link href="/courses" className="hover:text-[var(--brand-blue)]">
                Courses &amp; Batches
              </Link>
            </li>
            <li>
              <Link href="/materials" className="hover:text-[var(--brand-blue)]">
                Study Materials
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[var(--brand-blue)]">
                About &amp; Method
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[var(--brand-blue)]">
                Admissions Enquiry
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[var(--brand-blue)]">
                Portal Sign In
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Policies
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
            <li>
              <Link href="/legal/terms" className="hover:text-[var(--brand-blue)]">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/legal/privacy" className="hover:text-[var(--brand-blue)]">
                Privacy &amp; Minor Data
              </Link>
            </li>
            <li>
              <Link href="/legal/refunds" className="hover:text-[var(--brand-blue)]">
                Refund &amp; Cancellation
              </Link>
            </li>
            <li>
              <Link href="/legal/delivery" className="hover:text-[var(--brand-blue)]">
                Digital Delivery Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--border-rule)] px-4 py-4 text-center text-xs text-[var(--text-muted)] sm:px-6">
        &copy; {new Date().getFullYear()} {ACADEMY.name}, Ambattur. All rights reserved.
      </div>
    </footer>
  );
}
