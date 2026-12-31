'use client';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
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
        method: 'PATCH',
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
      className="surface-card max-w-2xl space-y-5 rounded-2xl p-6 sm:p-7"
    >
      {status && <AlertBanner tone="success">{status}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-name"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
          >
            Academy Name
          </label>
          <input
            id="set-name"
            required
            value={academyName}
            onChange={(e) => setAcademyName(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label
            htmlFor="set-signatory"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
          >
            Receipt Signatory (Founder)
          </label>
          <input
            id="set-signatory"
            required
            value={signatory}
            onChange={(e) => setSignatory(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="set-addr1"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
        >
          Address Line 1
        </label>
        <input
          id="set-addr1"
          required
          value={address1}
          onChange={(e) => setAddress1(e.target.value)}
          className="input-field"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-addr2"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
          >
            Address Line 2
          </label>
          <input
            id="set-addr2"
            required
            value={address2}
            onChange={(e) => setAddress2(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label
            htmlFor="set-phone"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
          >
            Contact Phone
          </label>
          <input
            id="set-phone"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input-field font-mono-num"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-cutoff"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
          >
            Staff Late Cutoff (IST, 24h)
          </label>
          <input
            id="set-cutoff"
            type="time"
            required
            value={cutoffTime}
            onChange={(e) => setCutoffTime(e.target.value)}
            className="input-field font-mono-num"
          />
        </div>
        <div>
          <label
            htmlFor="set-timing"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
          >
            Default Batch Timing
          </label>
          <input
            id="set-timing"
            required
            value={batchTiming}
            onChange={(e) => setBatchTiming(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="set-note"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]"
        >
          Receipt Footer Note
        </label>
        <input
          id="set-note"
          required
          value={receiptNote}
          onChange={(e) => setReceiptNote(e.target.value)}
          className="input-field"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="btn-press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand-blue)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 dark:text-[#080e18]"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="h-4 w-4" aria-hidden="true" />
        )}
        {saving ? 'Saving…' : 'Save Settings'}
      </button>
    </form>
  );
}
