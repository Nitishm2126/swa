'use client';

import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Clock, RefreshCw, ShieldCheck } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';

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
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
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

      const url = await QRCode.toDataURL(data.token, {
        width: 280,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      setQrDataUrl(url);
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
      <section className="surface-card rounded-2xl p-6 text-center">
        <div className="flex items-center justify-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--brand-gold)]" aria-hidden="true" />
          <p className="font-mono-num text-xs font-bold uppercase tracking-[0.08em] text-[var(--brand-gold)]">
            {label}
          </p>
        </div>
        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
          Staff scan this rotating HMAC token once daily to check in and open their roster.
        </p>

        {error ? (
          <AlertBanner tone="error" className="mt-5 text-left">
            {error}
          </AlertBanner>
        ) : (
          <div className="mx-auto mt-6 inline-flex items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-white p-3.5 shadow-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Rotating staff check-in QR for ${label}`}
                width={260}
                height={260}
                className="h-[260px] w-[260px]"
              />
            ) : (
              <div className="flex h-[260px] w-[260px] items-center justify-center text-xs text-slate-500">
                Generating QR…
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-rule)] pt-4 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-mono-num">
            <Clock className="h-3.5 w-3.5 text-[var(--brand-blue)]" aria-hidden="true" />
            Late after {cutoff} IST
          </span>
          <button
            type="button"
            onClick={() => void refreshToken()}
            className="btn-press inline-flex items-center gap-1.5 rounded-md border border-[var(--border-rule)] px-2.5 py-1 font-mono-num font-semibold text-[var(--brand-blue)] hover:bg-[var(--bg-subtle)]"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            {secondsLeft}s
          </button>
        </div>
      </section>

      <section className="surface-card rounded-2xl p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-rule)] pb-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              Today&apos;s Staff Check-Ins ({checkIns.length})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Live check-ins verified against rotating desk QR tokens.
            </p>
          </div>
          <Badge tone="neutral" mono>
            {dateIst || 'IST'}
          </Badge>
        </div>

        {checkIns.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--text-muted)]">
            No staff check-ins recorded yet today.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[var(--border-rule)]">
            {checkIns.map((rec) => (
              <div key={rec.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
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
                <Badge tone={rec.is_late ? 'crimson' : 'green'} mono>
                  {rec.is_late ? `LATE (+${rec.minutes_late}m)` : 'ON TIME'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
