'use client';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { ACADEMY } from '@/lib/constants';

export function AdminSettingsForm() {
  const [academyName, setAcademyName] = useState<string>(ACADEMY.name);
  const [signatory, setSignatory] = useState<string>(ACADEMY.founder);
  const [address1, setAddress1] = useState<string>(ACADEMY.addressLine1);
  const [address2, setAddress2] = useState<string>(ACADEMY.addressLine2);
  const [phone, setPhone] = useState<string>(ACADEMY.phoneDisplay);
  const [cutoffTime, setCutoffTime] = useState('18:10');
  const [batchTiming, setBatchTiming] = useState('6:00 PM – 8:00 PM');
  const [receiptNote, setReceiptNote] = useState(
    'Non-GST tuition fee receipt issued by Skill Wings Academy.',
  );
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetch('/api/admin/settings')
      .then((res) => res.json() as Promise<{ ok?: boolean; settings?: Record<string, string> }>)
      .then((data) => {
        if (!data.ok || !data.settings) return;
        const s = data.settings;
        setAcademyName(s.academy_name || ACADEMY.name);
        setSignatory(s.founder_signatory || ACADEMY.founder);
        setAddress1(s.address_line1 || ACADEMY.addressLine1);
        setAddress2(s.address_line2 || ACADEMY.addressLine2);
        setPhone(s.phone || ACADEMY.phoneDisplay);
        setCutoffTime(s.default_staff_cutoff_time || '18:10');
        setBatchTiming(s.default_batch_timing || '6:00 PM – 8:00 PM');
        setReceiptNote(s.receipt_footer_note || '');
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          academy_name: academyName,
          founder_signatory: signatory,
          address_line1: address1,
          address_line2: address2,
          phone,
          default_staff_cutoff_time: cutoffTime,
          default_batch_timing: batchTiming,
          receipt_footer_note: receiptNote,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save settings.');
        return;
      }
      setStatus('Academy settings saved and audited.');
    } catch {
      setError('Network error while saving settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl space-y-5 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
    >
      {status && (
        <div className="rounded-md border border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)] px-3.5 py-2.5 text-sm text-[var(--status-ok)]">
          {status}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-md border border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] px-3.5 py-2.5 text-sm text-[var(--brand-crimson)]"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-name"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Academy Name
          </label>
          <input
            id="set-name"
            value={academyName}
            onChange={(e) => setAcademyName(e.target.value)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="set-signatory"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Receipt Signatory (Founder)
          </label>
          <input
            id="set-signatory"
            value={signatory}
            onChange={(e) => setSignatory(e.target.value)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="set-addr1"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          Address Line 1
        </label>
        <input
          id="set-addr1"
          value={address1}
          onChange={(e) => setAddress1(e.target.value)}
          className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-addr2"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Address Line 2
          </label>
          <input
            id="set-addr2"
            value={address2}
            onChange={(e) => setAddress2(e.target.value)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="set-phone"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Contact Phone
          </label>
          <input
            id="set-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-cutoff"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Staff Late Cutoff (IST, 24h)
          </label>
          <input
            id="set-cutoff"
            type="time"
            value={cutoffTime}
            onChange={(e) => setCutoffTime(e.target.value)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="set-timing"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Default Batch Timing
          </label>
          <input
            id="set-timing"
            value={batchTiming}
            onChange={(e) => setBatchTiming(e.target.value)}
            className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="set-note"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          Receipt Footer Note
        </label>
        <input
          id="set-note"
          value={receiptNote}
          onChange={(e) => setReceiptNote(e.target.value)}
          className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 dark:text-[#0d131c]"
      >
        {saving ? 'Saving…' : 'Save Settings'}
      </button>
    </form>
  );
}
