'use client';

import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Clock, LogIn, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge, type BadgeTone } from '@/components/ui/badge';

interface AttendanceRow {
  id: string;
  staff_id: string;
  check_date: string;
  checked_in_at: string | null;
  checked_out_at: string | null;
  work_minutes: number | null;
  is_late: boolean;
  minutes_late: number;
  source: string;
  status: 'Not Checked In' | 'Checked In' | 'Checked Out' | 'Late' | 'Missing Checkout';
  staff: { profiles: { full_name: string; username: string } | null } | null;
}

interface TokenResponse {
  ok: boolean;
  error?: string;
  label?: string;
  token?: string;
  inToken?: string;
  outToken?: string;
  rotationSeconds?: number;
  cutoffTimeIst?: string;
  checkDateIst?: string;
  todayCheckIns?: AttendanceRow[];
}

function formatDuration(mins: number | null): string {
  if (mins === null || !Number.isFinite(mins)) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatIst(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function statusTone(status: AttendanceRow['status']): BadgeTone {
  switch (status) {
    case 'Checked Out':
      return 'success';
    case 'Checked In':
      return 'info';
    case 'Late':
      return 'warning';
    case 'Missing Checkout':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function AdminQrDisplay() {
  const [inQrUrl, setInQrUrl] = useState<string>('');
  const [outQrUrl, setOutQrUrl] = useState<string>('');
  const [label, setLabel] = useState('Main Academy Desk');
  const [cutoff, setCutoff] = useState('18:10');
  const [selectedDate, setSelectedDate] = useState('');
  const [dateIst, setDateIst] = useState('');
  const [rotationSec, setRotationSec] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refreshToken = useCallback(
    async (dateOverride?: string) => {
      try {
        const d = dateOverride ?? selectedDate;
        const qs = d ? `?date=${encodeURIComponent(d)}` : '';
        const res = await fetch(`/api/admin/staff-qr/token${qs}`, { cache: 'no-store' });
        const data = (await res.json()) as TokenResponse;
        const inTok = data.inToken || data.token;
        const outTok = data.outToken;
        if (!res.ok || !inTok) {
          setError(data.error || 'Could not load rotating QR tokens.');
          return;
        }
        setError(null);
        setLabel(data.label || 'Main Academy Desk');
        setCutoff(data.cutoffTimeIst || '18:10');
        setDateIst(data.checkDateIst || '');
        const rot = data.rotationSeconds || 15;
        setRotationSec(rot);
        setSecondsLeft(rot);
        setRows(data.todayCheckIns || []);

        const qrOpts = {
          width: 240,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
        };
        const [inUrl, outUrl] = await Promise.all([
          QRCode.toDataURL(inTok, qrOpts),
          outTok ? QRCode.toDataURL(outTok, qrOpts) : Promise.resolve(''),
        ]);
        setInQrUrl(inUrl);
        setOutQrUrl(outUrl);
      } catch {
        setError('Network error while refreshing QR codes.');
      }
    },
    [selectedDate],
  );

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
    <div className="space-y-6">
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {/* Separate Rotating IN & OUT QR Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="surface-card rounded-[12px] p-5 text-center">
          <div className="flex items-center justify-center gap-2">
            <LogIn className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
            <p className="font-mono-num text-xs font-semibold uppercase tracking-[0.06em] text-[var(--status-ok)]">
              IN QR &middot; Check-In
            </p>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {label} — scan on arrival (late after {cutoff} IST).
          </p>
          <div className="mx-auto mt-4 inline-flex items-center justify-center rounded-[12px] border border-[var(--border-strong)] bg-white p-3">
            {inQrUrl ? (
              <img
                src={inQrUrl}
                alt={`Rotating staff IN check-in QR for ${label}`}
                width={210}
                height={210}
                className="h-[210px] w-[210px]"
              />
            ) : (
              <div className="flex h-[210px] w-[210px] items-center justify-center text-xs text-slate-500">
                Generating IN QR…
              </div>
            )}
          </div>
        </section>

        <section className="surface-card rounded-[12px] p-5 text-center">
          <div className="flex items-center justify-center gap-2">
            <LogOut className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <p className="font-mono-num text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
              OUT QR &middot; Check-Out
            </p>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {label} — scan when leaving to compute working duration.
          </p>
          <div className="mx-auto mt-4 inline-flex items-center justify-center rounded-[12px] border border-[var(--border-strong)] bg-white p-3">
            {outQrUrl ? (
              <img
                src={outQrUrl}
                alt={`Rotating staff OUT check-out QR for ${label}`}
                width={210}
                height={210}
                className="h-[210px] w-[210px]"
              />
            ) : (
              <div className="flex h-[210px] w-[210px] items-center justify-center text-xs text-slate-500">
                Generating OUT QR…
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Sync / Cutoff Bar */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-[12px] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
          <Clock className="h-3.5 w-3.5 text-[var(--status-warn)]" aria-hidden="true" />
          <span className="font-mono-num">Late cutoff: {cutoff} IST</span>
        </span>
        <button
          type="button"
          onClick={() => void refreshToken()}
          className="portal-btn h-8 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Refresh ({secondsLeft}s)
        </button>
      </div>

      {/* Daily Attendance & Date-Wise History */}
      <section className="surface-card overflow-hidden rounded-[12px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Staff Attendance Board ({dateIst || 'IST'})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Daily IN/OUT times, working duration, and missing-checkout tracking.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="qr-history-date" className="sr-only">
              Filter attendance date
            </label>
            <input
              id="qr-history-date"
              type="date"
              value={selectedDate || dateIst}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                void refreshToken(e.target.value);
              }}
              className="input-field h-9 w-auto text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Staff</th>
                <th>Check-In (IST)</th>
                <th>Check-Out (IST)</th>
                <th className="text-right">Duration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-sm text-[var(--text-muted)]">
                    No active staff records for this date.
                  </td>
                </tr>
              ) : (
                rows.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <div className="font-medium text-[var(--text-primary)]">
                        {rec.staff?.profiles?.full_name || 'Staff Member'}
                      </div>
                      <div className="font-mono-num text-[11px] text-[var(--text-tertiary)]">
                        @{rec.staff?.profiles?.username || 'unknown'}
                      </div>
                    </td>
                    <td className="font-mono-num text-xs">
                      {formatIst(rec.checked_in_at)}
                      {rec.is_late && (
                        <span className="ml-1.5 text-[11px] text-[var(--status-warn)]">
                          (+{rec.minutes_late}m)
                        </span>
                      )}
                    </td>
                    <td className="font-mono-num text-xs">{formatIst(rec.checked_out_at)}</td>
                    <td className="text-right font-mono-num text-xs font-medium">
                      {formatDuration(rec.work_minutes)}
                    </td>
                    <td>
                      <Badge tone={statusTone(rec.status)} dot>
                        {rec.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
