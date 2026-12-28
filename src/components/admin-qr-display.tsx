'use client';

import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Clock, RefreshCw } from 'lucide-react';

interface CheckInRecord {
  id: string;
  checked_in_at: string;
  is_late: boolean;
  minutes_late: number;
  source: string;
  staff: { profiles: { full_name: string; username: string } | null } | null;
}

interface TokenResponse {
  ok: boolean;
  error?: string;
  label?: string;
  token?: string;
  rotationSeconds?: number;
  cutoffTimeIst?: string;
  checkDateIst?: string;
  todayCheckIns?: CheckInRecord[];
}

export function AdminQrDisplay() {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [label, setLabel] = useState('Main Academy Desk');
  const [cutoff, setCutoff] = useState('18:10');
  const [dateIst, setDateIst] = useState('');
  const [rotationSec, setRotationSec] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refreshToken = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/staff-qr/token', { cache: 'no-store' });
      const data = (await res.json()) as TokenResponse;
      if (!res.ok || !data.token) {
        setError(data.error || 'Could not load rotating QR token.');
        return;
      }
      setError(null);
      setLabel(data.label || 'Main Academy Desk');
      setCutoff(data.cutoffTimeIst || '18:10');
      setDateIst(data.checkDateIst || '');
      const rot = data.rotationSeconds || 15;
      setRotationSec(rot);
      setSecondsLeft(rot);
      setCheckIns(data.todayCheckIns || []);

      const svg = await QRCode.toString(data.token, {
        type: 'svg',
        width: 280,
        margin: 2,
        color: { dark: '#141a23', light: '#ffffff' },
      });
      setSvgMarkup(svg);
    } catch {
      setError('Network error while refreshing QR code.');
    }
  }, []);

  useEffect(() => {
    void refreshToken();
  }, [refreshToken]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void refreshToken();
          return rotationSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [refreshToken, rotationSec]);

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-center">
        <p className="font-mono-num text-xs uppercase tracking-[0.08em] text-[var(--brand-gold)]">
          {label}
        </p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Staff scan this code once daily to check in and open their student batch roster.
        </p>

        {error ? (
          <div className="mt-6 rounded-md border border-[var(--brand-gold)]/50 bg-[var(--brand-gold-soft)] p-4 text-sm text-[var(--text-primary)]">
            {error}
          </div>
        ) : (
          <div
            className="mx-auto mt-6 inline-block rounded-lg border border-[var(--border-strong)] bg-white p-3"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
        )}

        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-rule)] pt-4 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-mono-num">
            <Clock className="h-3.5 w-3.5 text-[var(--brand-blue)]" aria-hidden="true" />
            Late after {cutoff} IST
          </span>
          <button
            type="button"
            onClick={() => void refreshToken()}
            className="inline-flex items-center gap-1 font-mono-num font-medium text-[var(--brand-blue)] hover:underline"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            {secondsLeft}s
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-rule)] pb-3">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Today’s Staff Check-Ins
          </h2>
          <span className="font-mono-num text-xs text-[var(--text-muted)]">{dateIst || 'IST'}</span>
        </div>

        {checkIns.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--text-muted)]">
            No staff check-ins recorded yet today.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border-rule)]">
            {checkIns.map((rec) => (
              <div key={rec.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {rec.staff?.profiles?.full_name || 'Staff Member'}
                  </p>
                  <p className="font-mono-num text-xs text-[var(--text-muted)]">
                    @{rec.staff?.profiles?.username || 'unknown'} &middot;{' '}
                    {new Date(rec.checked_in_at).toLocaleTimeString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span
                  className={`rounded px-2 py-0.5 font-mono-num text-xs font-semibold ${
                    rec.is_late
                      ? 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                      : 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]'
                  }`}
                >
                  {rec.is_late ? `LATE (+${rec.minutes_late}m)` : 'ON TIME'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
