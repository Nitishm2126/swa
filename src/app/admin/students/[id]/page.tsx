import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface StudentDetail {
  profile_id: string;
  admission_no: string;
  grade: number;
  parent_name: string;
  parent_phone: string;
  school_name: string | null;
  joined_on: string | null;
  username: string;
  full_name: string;
  status: string;
  board_code: string;
}

export default async function AdminStudent360Page({ params }: { params: Promise<{ id: string }> }) {
  const { profile } = await requireRole(['ADMIN']);
  const { id } = await params;
  const db = getDb();
  if (!db) notFound();

  const student = await db
    .prepare(
      `SELECT s.profile_id, s.admission_no, s.grade, s.parent_name, s.parent_phone,
              s.school_name, s.joined_on,
              p.username, p.full_name, p.status, b.code AS board_code
       FROM students s
       JOIN profiles p ON p.id = s.profile_id
       JOIN boards b ON b.id = s.board_id
       WHERE s.profile_id = ?`,
    )
    .bind(id)
    .first<StudentDetail>();

  if (!student) notFound();

  const [enrollmentsRes, attRes, marksRes, quizRes, feesRes, matRes] = await Promise.all([
    db
      .prepare(
        `SELECT b.name, b.code, be.enrolled_at, be.left_at
         FROM batch_enrollments be
         JOIN batches b ON b.id = be.batch_id
         WHERE be.student_id = ?
         ORDER BY be.enrolled_at DESC`,
      )
      .bind(id)
      .all<{ name: string; code: string; enrolled_at: string; left_at: string | null }>(),
    db
      .prepare('SELECT status FROM attendance_records WHERE student_id = ?')
      .bind(id)
      .all<{ status: string }>(),
    db
      .prepare(
        `SELECT m.id, m.origin, m.obtained_marks, m.max_marks, m.is_absent, m.verification_status,
                e.title, e.exam_date, s.name AS subject_name
         FROM student_marks m
         JOIN examinations e ON e.id = m.examination_id
         JOIN subjects s ON s.id = e.subject_id
         WHERE m.student_id = ?
         ORDER BY e.exam_date DESC
         LIMIT 30`,
      )
      .bind(id)
      .all<{
        id: string;
        origin: string;
        obtained_marks: number | null;
        max_marks: number;
        is_absent: number;
        verification_status: string;
        title: string;
        exam_date: string;
        subject_name: string;
      }>(),
    db
      .prepare(
        `SELECT qa.id, q.title, qa.score, qa.max_score, qa.submitted_at
         FROM quiz_attempts qa
         JOIN quizzes q ON q.id = qa.quiz_id
         WHERE qa.student_id = ?
         ORDER BY qa.started_at DESC
         LIMIT 20`,
      )
      .bind(id)
      .all<{
        id: string;
        title: string;
        score: number | null;
        max_score: number | null;
        submitted_at: string | null;
      }>(),
    db
      .prepare(
        `SELECT f.id, f.label, f.base_amount, f.discount_amount, f.due_date, f.status,
                COALESCE((SELECT SUM(fp.amount) FROM fee_payments fp WHERE fp.fee_record_id = f.id), 0) AS paid
         FROM fee_records f
         WHERE f.student_id = ?
         ORDER BY f.due_date DESC`,
      )
      .bind(id)
      .all<{
        id: string;
        label: string;
        base_amount: number;
        discount_amount: number;
        due_date: string;
        status: string;
        paid: number;
      }>(),
    db
      .prepare(
        `SELECT e.id, m.title, e.source, e.status, e.expires_at
         FROM material_entitlements e
         JOIN materials m ON m.id = e.material_id
         WHERE e.profile_id = ?
         ORDER BY e.expires_at DESC`,
      )
      .bind(id)
      .all<{ id: string; title: string; source: string; status: string; expires_at: string }>(),
  ]);

  const att = attRes.results ?? [];
  const attOk = att.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  const attPct = att.length > 0 ? Math.round((attOk / att.length) * 100) : null;
  const fees = feesRes.results ?? [];
  const feePending = fees.reduce(
    (sum, f) =>
      sum + Math.max(0, Number(f.base_amount) - Number(f.discount_amount) - Number(f.paid)),
    0,
  );

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title={`${student.full_name} (360° Profile)`}
      subtitle={`${student.admission_no} · @${student.username} · ${student.grade}th ${student.board_code} · Status: ${student.status}`}
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/admin/students"
            className="text-xs font-semibold text-[var(--brand-blue)] hover:underline"
          >
            &larr; Back to Students
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Parent Contact</p>
            <p className="mt-1 text-sm font-semibold">{student.parent_name}</p>
            <p className="font-mono-num text-xs text-[var(--text-secondary)]">
              {student.parent_phone}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Attendance</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold">
              {attPct !== null ? `${attPct}%` : '—'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{att.length} sessions recorded</p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Pending Fees</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold">
              ₹{feePending.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Materials &amp; Quizzes</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold">
              {(matRes.results ?? []).length} / {(quizRes.results ?? []).length}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Batch Enrollment History */}
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 font-display text-base font-semibold">Batch Enrollments</h2>
            <ul className="divide-y divide-[var(--border-rule)] text-xs">
              {(enrollmentsRes.results ?? []).map((en, i) => (
                <li key={i} className="flex items-center justify-between py-2">
                  <span className="font-medium">
                    {en.name}{' '}
                    <span className="font-mono-num text-[var(--text-muted)]">({en.code})</span>
                  </span>
                  <span className="font-mono-num text-[var(--text-muted)]">
                    {en.left_at ? 'Transferred' : 'Active'}
                  </span>
                </li>
              ))}
              {(enrollmentsRes.results ?? []).length === 0 && (
                <li className="py-2 text-[var(--text-muted)]">No batch enrollments yet.</li>
              )}
            </ul>
          </section>

          {/* E-Material Entitlements */}
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 font-display text-base font-semibold">E-Material Entitlements</h2>
            <ul className="divide-y divide-[var(--border-rule)] text-xs">
              {(matRes.results ?? []).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="font-medium">{m.title}</span>
                  <span className="font-mono-num text-[var(--text-muted)]">
                    {m.status} · exp{' '}
                    {new Date(m.expires_at).toLocaleDateString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                    })}
                  </span>
                </li>
              ))}
              {(matRes.results ?? []).length === 0 && (
                <li className="py-2 text-[var(--text-muted)]">No material entitlements yet.</li>
              )}
            </ul>
          </section>
        </div>

        {/* Marks (Tuition + School) */}
        <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
          <div className="border-b border-[var(--border-rule)] px-5 py-3">
            <h2 className="font-display text-base font-semibold">
              Exam Marks (Tuition &amp; School)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Origin</th>
                  <th className="px-4 py-2.5">Exam / Subject</th>
                  <th className="px-4 py-2.5">Score</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {(marksRes.results ?? []).map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 font-mono-num">{m.exam_date}</td>
                    <td className="px-4 py-2.5 font-mono-num">{m.origin}</td>
                    <td className="px-4 py-2.5">
                      {m.title} ({m.subject_name})
                    </td>
                    <td className="px-4 py-2.5 font-mono-num font-semibold">
                      {m.is_absent ? 'ABSENT' : `${m.obtained_marks ?? 0} / ${m.max_marks}`}
                    </td>
                    <td className="px-4 py-2.5 font-mono-num">{m.verification_status}</td>
                  </tr>
                ))}
                {(marksRes.results ?? []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-5 text-center text-[var(--text-muted)]">
                      No marks recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Fees & Quiz History */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 font-display text-base font-semibold">Fee Ledger</h2>
            <ul className="divide-y divide-[var(--border-rule)] text-xs">
              {fees.map((f) => {
                const net = Number(f.base_amount) - Number(f.discount_amount);
                return (
                  <li key={f.id} className="flex items-center justify-between py-2">
                    <span>
                      <span className="font-medium">{f.label}</span>
                      <span className="ml-2 font-mono-num text-[var(--text-muted)]">
                        due {f.due_date}
                      </span>
                    </span>
                    <span className="font-mono-num font-semibold">
                      ₹{Number(f.paid)} / ₹{net} ({f.status})
                    </span>
                  </li>
                );
              })}
              {fees.length === 0 && (
                <li className="py-2 text-[var(--text-muted)]">No fee records yet.</li>
              )}
            </ul>
          </section>

          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 font-display text-base font-semibold">Quiz Attempts</h2>
            <ul className="divide-y divide-[var(--border-rule)] text-xs">
              {(quizRes.results ?? []).map((q) => (
                <li key={q.id} className="flex items-center justify-between py-2">
                  <span className="font-medium">{q.title}</span>
                  <span className="font-mono-num font-semibold">
                    {q.submitted_at ? `${q.score ?? 0} / ${q.max_score ?? 0}` : 'In progress'}
                  </span>
                </li>
              ))}
              {(quizRes.results ?? []).length === 0 && (
                <li className="py-2 text-[var(--text-muted)]">No quiz attempts yet.</li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </PortalShell>
  );
}
