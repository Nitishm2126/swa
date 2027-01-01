import { Clock } from 'lucide-react';
import { AdminQrDisplay } from '@/components/admin-qr-display';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { AttendanceRing } from '@/components/ui/data-viz';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function AdminStaffQrPage() {
  const { profile } = await requireRole(['ADMIN']);
  const db = getDb();
  const todayIst = getIstDateAndTime(new Date()).dateStr;

  let expectedStaff = 0;
  let checkedInToday = 0;
  let lateToday = 0;
  let cutoffTime = '18:10';

  if (db) {
    const [expRow, recRow, setRow] = await Promise.all([
      db
        .prepare("SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'STAFF' AND status = 'ACTIVE'")
        .first<{ cnt: number }>(),
      db
        .prepare(
          `SELECT COUNT(*) AS cnt, SUM(CASE WHEN is_late = 1 THEN 1 ELSE 0 END) AS late
           FROM staff_attendance_records WHERE check_date = ?`,
        )
        .bind(todayIst)
        .first<{ cnt: number; late: number | null }>(),
      db
        .prepare('SELECT default_staff_cutoff_time FROM academy_settings WHERE id = 1')
        .first<{ default_staff_cutoff_time: string }>(),
    ]);
    expectedStaff = Number(expRow?.cnt ?? 0);
    checkedInToday = Number(recRow?.cnt ?? 0);
    lateToday = Number(recRow?.late ?? 0);
    cutoffTime = setRow?.default_staff_cutoff_time || cutoffTime;
  }

  const pct =
    expectedStaff > 0 ? Math.min(100, Math.round((checkedInToday / expectedStaff) * 100)) : null;

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Staff QR Check-In Desk"
      subtitle="Live rotating desk QR code for daily staff check-in with automatic late-arrival flagging."
      navItems={ADMIN_NAV}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-8 min-w-0">
          <AdminQrDisplay />
        </div>
        <aside className="col-span-12 xl:col-span-4 space-y-4">
          <Card>
            <CardHeader
              title="Today's Staff Check-In"
              description={todayIst}
              action={
                <Badge tone="warning" mono>
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Cutoff {cutoffTime} IST
                </Badge>
              }
            />
            <div className="mt-5 flex items-center gap-4">
              <AttendanceRing percentage={pct} label="Staff checked in" size={84} />
              <div className="space-y-1 text-[13px]">
                <p className="font-mono-num text-[22px] font-semibold text-[var(--text-primary)]">
                  {checkedInToday} / {expectedStaff}
                </p>
                <p className="text-[var(--text-secondary)]">Active staff checked in today</p>
                <p className="text-[12px] text-[var(--text-tertiary)]">
                  {lateToday} flagged late after {cutoffTime} IST
                </p>
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </PortalShell>
  );
}
