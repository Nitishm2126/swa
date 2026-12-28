'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, CheckCircle2 } from 'lucide-react';

interface CheckInResponse {
  ok: boolean;
  error?: string;
  alreadyCheckedIn?: boolean;
  redirectTo?: string;
  checkIn?: {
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
        // Jump straight into marking assigned batch student attendance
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

  return (
    <div className="max-w-xl space-y-6">
      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <p className="text-sm text-[var(--text-secondary)]">
          Scan the rotating QR displayed on the Admin desk screen once per day. Your check-in is
          recorded immediately (late arrival flagged if after cutoff) and opens your student batch
          attendance roster.
        </p>

        {result && (
          <div className="mt-5 flex items-start gap-3 rounded-md border border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)] p-4">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]"
              aria-hidden="true"
            />
            <div className="text-sm">
              <p className="font-semibold text-[var(--text-primary)]">
                {result.alreadyCheckedIn
                  ? 'Already checked in today'
                  : result.checkIn?.is_late
                    ? `Checked in — LATE (+${result.checkIn.minutes_late} min)`
                    : 'Checked in — ON TIME'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Opening your student attendance roster…
              </p>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-md border border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] px-3.5 py-2.5 text-sm text-[var(--brand-crimson)]"
          >
            {error}
          </div>
        )}

        <div id="staff-qr-reader" className="mt-5 overflow-hidden rounded-md" />

        {!cameraActive && !result && (
          <button
            type="button"
            onClick={() => void startCamera()}
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] dark:text-[#0d131c]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Open Camera Scanner
          </button>
        )}
      </section>

      <form
        onSubmit={handleManualSubmit}
        className="space-y-3 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5"
      >
        <label
          htmlFor="manual-qr-token"
          className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]"
        >
          Manual Token (Desktop / Test Fallback)
        </label>
        <div className="flex gap-2">
          <input
            id="manual-qr-token"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Paste rotating token..."
            className="h-11 flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center rounded-md border border-[var(--border-strong)] px-4 text-sm font-medium"
          >
            Check In
          </button>
        </div>
      </form>
    </div>
  );
}
