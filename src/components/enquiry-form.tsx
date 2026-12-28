'use client';

import type { FormEvent } from 'react';
import { useRef, useState } from 'react';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/constants';
import { enquirySchema } from '@/lib/validation';

interface FieldErrors {
  name?: string;
  phone?: string;
  grade?: string;
  board?: string;
  message?: string;
}

export function EnquiryForm() {
  const summaryRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [grade, setGrade] = useState<'7th' | '8th' | '9th' | '10th' | '11th' | '12th' | 'Other'>(
    '10th',
  );
  const [board, setBoard] = useState<'Matric' | 'CBSE' | 'Other'>('Matric');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setErrors({});

    const parsed = enquirySchema.safeParse({ name, phone, grade, board, message, website });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setFormError(
          payload.error ||
            'Could not save your enquiry right now. You can message us directly on WhatsApp.',
        );
        return;
      }
      setSubmitted(true);
      setName('');
      setPhone('');
      setMessage('');
    } catch {
      setFormError('Network error. Please try again or reach us directly on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  }

  const errorEntries = Object.entries(errors);
  const waFallback = buildWhatsAppUrl(
    `Hi, I'm interested in Skill Wings Academy (${grade} Standard, ${board}). ${message || 'Please share batch and fee details.'}`,
  );

  if (submitted) {
    return (
      <div className="rounded-lg border border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)] p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Enquiry Received
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Thank you for contacting Skill Wings Academy. Our team will reach out shortly with
              batch timings and availability.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="mt-4 inline-flex h-11 items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Send another enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {errorEntries.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-md border border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] p-4 text-sm text-[var(--brand-crimson)]"
        >
          <p className="font-semibold">Please fix the following before submitting:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {errorEntries.map(([field, text]) => (
              <li key={field}>
                <a href={`#enquiry-${field}`} className="underline">
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-md border border-[var(--brand-gold)]/50 bg-[var(--brand-gold-soft)] p-4 text-sm text-[var(--text-primary)]"
        >
          <p>{formError}</p>
          <a
            href={waFallback}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-2 font-semibold text-[var(--brand-blue)] underline"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Send on WhatsApp instead
          </a>
        </div>
      )}

      {/* Honeypot field — hidden from real visitors */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="enquiry-website">Website</label>
        <input
          id="enquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-name"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Student or Parent Name <span className="text-[var(--brand-crimson)]">*</span>
          </label>
          <input
            id="enquiry-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'enquiry-name-err' : undefined}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            placeholder="e.g., Priya Raman"
          />
          {errors.name && (
            <p id="enquiry-name-err" className="mt-1 text-xs text-[var(--brand-crimson)]">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="enquiry-phone"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Phone / WhatsApp Number <span className="text-[var(--brand-crimson)]">*</span>
          </label>
          <input
            id="enquiry-phone"
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'enquiry-phone-err' : undefined}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm text-[var(--text-primary)]"
            placeholder="+91 98765 43210"
          />
          {errors.phone && (
            <p id="enquiry-phone-err" className="mt-1 text-xs text-[var(--brand-crimson)]">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-grade"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Class / Standard
          </label>
          <select
            id="enquiry-grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value as typeof grade)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            {(['7th', '8th', '9th', '10th', '11th', '12th', 'Other'] as const).map((g) => (
              <option key={g} value={g}>
                {g === 'Other' ? 'Other' : `${g} Standard`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="enquiry-board"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Board
          </label>
          <select
            id="enquiry-board"
            value={board}
            onChange={(e) => setBoard(e.target.value as typeof board)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="Matric">Matric (State Board)</option>
            <option value="CBSE">CBSE</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="enquiry-message"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          Subjects or Question <span className="text-[var(--brand-crimson)]">*</span>
        </label>
        <textarea
          id="enquiry-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'enquiry-message-err' : undefined}
          className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm text-[var(--text-primary)]"
          placeholder="Ask about evening batches, subjects covered, or study materials..."
        />
        {errors.message && (
          <p id="enquiry-message-err" className="mt-1 text-xs text-[var(--brand-crimson)]">
            {errors.message}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 items-center justify-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 dark:text-[#0d131c]"
        >
          {submitting ? 'Submitting…' : 'Submit Enquiry'}
        </button>
        <a
          href={waFallback}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
        >
          <MessageCircle className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
          Message on WhatsApp
        </a>
      </div>
    </form>
  );
}
