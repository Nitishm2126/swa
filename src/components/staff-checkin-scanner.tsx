'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, CheckCircle2 } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';

interface CheckInResponse {
  ok: boolean;
  error?: string;
  alreadyCheckedIn?: boolean;
  redirectTo?: string;
  isLate?: boolean;
  minutesLate?: number;
  record?: {
    checked_in_at: string;
    is_late: boolean;
    minutes_late: number;
  };
}

export function StaffCheckInScanner() {
  const router = useRouter();
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckInResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitToken = useCallback(
    async (token: string) => {
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch('/api/staff/check-in', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const data = (await res.json()) as CheckInResponse;
        if (!res.ok || !data.ok) {
          setError(data.error || 'Check-in failed.');
          return;
        }
        setResult(data);
        if (scannerRef.current) {
          await scannerRef.current.stop().catch(() => {});
          setCameraActive(false);
        }
        window.setTimeout(() => {
          router.push(data.redirectTo || '/staff/attendance');
        }, 1400);
      } catch {
        setError('Network error while checking in.');
      } finally {
        setSubmitting(false);
      }
    },
    [router],
  );

  async function startCamera() {
    setError(null);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode('staff-qr-reader');
      scannerRef.current = instance;
      setCameraActive(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void submitToken(decodedText);
        },
        () => {},
      );
    } catch {
      setCameraActive(false);
      setError('Camera permission unavailable. Allow camera access or paste token below.');
    }
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        void scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manualToken.trim()) return;
    await submitToken(manualToken.trim());
  }

  const isLate = result?.alreadyCheckedIn
    ? Boolean(result.record?.is_late)
    : Boolean(result?.isLate);
  const minutesLate = result?.alreadyCheckedIn
    ? Number(result.record?.minutes_late ?? 0)
    : Number(result?.minutesLate ?? 0);

  return (
    <div className="max-w-xl space-y-6">
      <section className="surface-card rounded-2xl p-6">
        <p className="text-sm text-[var(--text-secondary)]">
          Scan the rotating QR displayed on the Admin desk screen once per day. Your check-in is
          recorded immediately (late arrival flagged if after cutoff) and opens your student batch
          attendance roster.
        </p>

        {result && (
          <div
            className={`mt-5 flex items-start gap-3 rounded-xl border p-4 ${
              isLate
                ? 'border-[var(--brand-gold)]/45 bg-[var(--brand-gold-soft)]'
                : 'border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)]'
            }`}
          >
            <CheckCircle2
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                isLate ? 'text-[var(--brand-gold)]' : 'text-[var(--status-ok)]'
              }`}
              aria-hidden="true"
            />
            <div className="text-sm">
              <p className="font-bold text-[var(--text-primary)]">
                {result.alreadyCheckedIn
                  ? `Already checked in today${isLate ? ` (LATE +${minutesLate} min)` : ' (ON TIME)'}`
                  : isLate
                    ? `Checked in — LATE (+${minutesLate} min)`
                    : 'Checked in — ON TIME'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Opening your student attendance roster…
              </p>
            </div>
          </div>
        )}

        {error && (
          <AlertBanner tone="error" className="mt-5">
            {error}
          </AlertBanner>
        )}

        <div id="staff-qr-reader" className="mt-5 overflow-hidden rounded-xl" />

        {!cameraActive && !result && (
          <button
            type="button"
            onClick={() => void startCamera()}
            className="btn-press mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand-blue)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] dark:text-[#080e18]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Open Camera Scanner
          </button>
        )}
      </section>

      <form onSubmit={handleManualSubmit} className="surface-card space-y-3 rounded-2xl p-5">
        <label
          htmlFor="manual-qr-token"
          className="block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-muted)]"
        >
          Manual Token (Desktop / Test Fallback)
        </label>
        <div className="flex gap-2">
          <input
            id="manual-qr-token"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Paste rotating token..."
            className="input-field flex-1 font-mono-num text-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="btn-press inline-flex h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
          >
            Check In
          </button>
        </div>
      </form>
    </div>
  );
}
