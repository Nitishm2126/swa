'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, CheckCircle2 } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';

interface CheckInResponse {
  ok: boolean;
  mode?: 'IN' | 'OUT';
  error?: string;
  alreadyCheckedIn?: boolean;
  alreadyCheckedOut?: boolean;
  workMinutes?: number;
  redirectTo?: string;
  isLate?: boolean;
  minutesLate?: number;
  record?: {
    checked_in_at: string;
    is_late: boolean;
    minutes_late: number;
  };
}

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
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
          setError(data.error || 'QR scan failed.');
          return;
        }
        setResult(data);
        if (scannerRef.current) {
          await scannerRef.current.stop().catch(() => {});
          setCameraActive(false);
        }
        window.setTimeout(() => {
          router.push(data.redirectTo || '/staff/attendance');
        }, 1600);
      } catch {
        setError('Network error while scanning QR.');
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

  const isOut = result?.mode === 'OUT';
  const isLate = result?.alreadyCheckedIn
    ? Boolean(result.record?.is_late)
    : Boolean(result?.isLate);
  const minutesLate = result?.alreadyCheckedIn
    ? Number(result.record?.minutes_late ?? 0)
    : Number(result?.minutesLate ?? 0);

  return (
    <div className="max-w-xl space-y-5">
      <section className="surface-card rounded-[12px] p-5 sm:p-6">
        <p className="text-sm text-[var(--text-secondary)]">
          Scan the Admin desk <strong>IN QR</strong> on arrival to record check-in, and the{' '}
          <strong>OUT QR</strong> when leaving to calculate working hours.
        </p>

        {result && (
          <div
            className={`mt-5 flex items-start gap-3 rounded-xl border p-4 ${
              !isOut && isLate
                ? 'border-[var(--status-warn)]/45 bg-[var(--status-warn-soft)]'
                : 'border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)]'
            }`}
          >
            <CheckCircle2
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                !isOut && isLate ? 'text-[var(--status-warn)]' : 'text-[var(--status-ok)]'
              }`}
              aria-hidden="true"
            />
            <div className="text-sm">
              <p className="font-semibold text-[var(--text-primary)]">
                {isOut
                  ? result.alreadyCheckedOut
                    ? `Already checked out (${formatDuration(result.workMinutes ?? 0)} worked)`
                    : `Checked out — total duration: ${formatDuration(result.workMinutes ?? 0)}`
                  : result.alreadyCheckedIn
                    ? `Already checked in today${isLate ? ` (LATE +${minutesLate}m)` : ' (ON TIME)'}`
                    : isLate
                      ? `Checked in — LATE (+${minutesLate}m)`
                      : 'Checked in — ON TIME'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {isOut ? 'Returning to Staff Overview…' : 'Opening your student attendance roster…'}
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
            className="btn-press mt-5 inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-5 text-sm font-medium text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Open Camera Scanner
          </button>
        )}
      </section>

      <form onSubmit={handleManualSubmit} className="surface-card space-y-3 rounded-[12px] p-5">
        <label
          htmlFor="manual-qr-token"
          className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]"
        >
          Manual Token (IN or OUT Fallback)
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="manual-qr-token"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Paste rotating IN or OUT token..."
            className="input-field flex-1 font-mono-num text-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="portal-btn h-10 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            Submit Scan
          </button>
        </div>
      </form>
    </div>
  );
}
