import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface ResultRow {
  id: string;
  examination_id: string;
  max_marks: number;
  obtained_marks: number | null;
  is_absent: number;
  exam_title: string;
  exam_date: string;
  subject_name: string;
  batch_avg: number | null;
  anon_rank: number | null;
  peer_count: number | null;
}

interface SchoolAvgRow {
  subject_name: string;
  avg_pct: number;
}

export default async function StudentResultsPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const db = getDb();

  let results: ResultRow[] = [];
  let schoolAvgs: SchoolAvgRow[] = [];
  let attendancePct: number | null = null;

  if (db) {
    // Anonymized numeric batch average & rank computed strictly inside SQL (never leaks peer names/scores)
    const [res, schRes, attRes] = await Promise.all([
      db
        .prepare(
          `SELECT m.id, m.examination_id, m.max_marks, m.obtained_marks, m.is_absent,
                  e.title AS exam_title, e.exam_date, s.name AS subject_name,
                  (SELECT ROUND(AVG(pm.obtained_marks), 1)
                   FROM student_marks pm
                   WHERE pm.examination_id = m.examination_id AND pm.is_absent = 0) AS batch_avg,
                  (SELECT COUNT(*) + 1
                   FROM student_marks pm
                   WHERE pm.examination_id = m.examination_id AND pm.is_absent = 0
                     AND pm.obtained_marks > m.obtained_marks) AS anon_rank,
                  (SELECT COUNT(*)
                   FROM student_marks pm
                   WHERE pm.examination_id = m.examination_id AND pm.is_absent = 0) AS peer_count
           FROM student_marks m
           JOIN examinations e ON e.id = m.examination_id
           JOIN subjects s ON s.id = e.subject_id
           WHERE m.student_id = ? AND m.origin = 'TUITION' AND e.is_published = 1
           ORDER BY e.exam_date DESC`,
        )
        .bind(userId)
        .all<ResultRow>(),
      db
        .prepare(
          `SELECT s.name AS subject_name,
                  ROUND(AVG((m.obtained_marks * 100.0) / m.max_marks), 1) AS avg_pct
           FROM student_marks m
           JOIN examinations e ON e.id = m.examination_id
           JOIN subjects s ON s.id = e.subject_id
           WHERE m.student_id = ? AND m.origin = 'SCHOOL' AND m.verification_status = 'APPROVED'
             AND m.is_absent = 0 AND m.max_marks > 0
           GROUP BY s.name`,
        )
        .bind(userId)
        .all<SchoolAvgRow>(),
      db
        .prepare('SELECT status FROM attendance_records WHERE student_id = ?')
        .bind(userId)
        .all<{ status: string }>(),
    ]);
    results = res.results ?? [];
    schoolAvgs = schRes.results ?? [];
    const att = attRes.results ?? [];
    if (att.length > 0) {
      const ok = att.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      attendancePct = Math.round((ok / att.length) * 100);
    }
  }

  // Subject-wise Tuition averages
  const tuitionBySubject = new Map<string, number[]>();
  for (const r of results) {
    if (r.is_absent || !r.max_marks || r.obtained_marks === null) continue;
    const pct = Math.round((r.obtained_marks / r.max_marks) * 100);
    const list = tuitionBySubject.get(r.subject_name) ?? [];
    list.push(pct);
    tuitionBySubject.set(r.subject_name, list);
  }
  const tuitionAvgs = Array.from(tuitionBySubject.entries()).map(([subject_name, scores]) => ({
    subject_name,
    avg_pct: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
  }));

  const sortedSubjects = [...tuitionAvgs].sort((a, b) => b.avg_pct - a.avg_pct);
  const strongest = sortedSubjects[0] ?? null;
  const weakest = sortedSubjects.length > 1 ? sortedSubjects[sortedSubjects.length - 1] : null;
  const overallTuitionPct =
    tuitionAvgs.length > 0
      ? Math.round(tuitionAvgs.reduce((a, b) => a + b.avg_pct, 0) / tuitionAvgs.length)
      : null;

  const schoolMap = new Map(schoolAvgs.map((s) => [s.subject_name, Math.round(s.avg_pct)]));
  const allCompareSubjects = Array.from(
    new Set([...tuitionAvgs.map((t) => t.subject_name), ...schoolAvgs.map((s) => s.subject_name)]),
  );

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Tuition Results & Analytics"
      subtitle="Personal performance trends, school vs. tuition comparison, and anonymized batch average / rank."
      navItems={STUDENT_NAV}
    >
      <div className="space-y-6">
        {/* Personal Analytics Summary Strip */}
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Overall Tuition Avg</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold">
              {overallTuitionPct !== null ? `${overallTuitionPct}%` : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Attendance Rate</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--brand-blue)]">
              {attendancePct !== null ? `${attendancePct}%` : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Strongest Subject</p>
            <p className="mt-1 text-sm font-bold text-[var(--status-ok)]">
              {strongest ? `${strongest.subject_name} (${strongest.avg_pct}%)` : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs uppercase text-[var(--text-muted)]">Needs Focus</p>
            <p className="mt-1 text-sm font-bold text-[var(--brand-gold)]">
              {weakest ? `${weakest.subject_name} (${weakest.avg_pct}%)` : '—'}
            </p>
          </div>
        </div>

        {/* School vs Tuition Comparison Bars */}
        {allCompareSubjects.length > 0 && (
          <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-4 font-display text-base font-semibold">
              Tuition vs. Verified School Performance
            </h2>
            <div className="space-y-4">
              {allCompareSubjects.map((sub) => {
                const tPct = tuitionAvgs.find((x) => x.subject_name === sub)?.avg_pct ?? null;
                const sPct = schoolMap.get(sub) ?? null;
                return (
                  <div key={sub} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">{sub}</span>
                      <span className="font-mono-num text-[var(--text-muted)]">
                        Tuition {tPct !== null ? `${tPct}%` : '—'} &middot; School{' '}
                        {sPct !== null ? `${sPct}%` : '—'}
                      </span>
                    </div>
                    {tPct !== null && (
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--brand-blue)]"
                          style={{ width: `${tPct}%` }}
                        />
                      </div>
                    )}
                    {sPct !== null && (
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--brand-gold)]"
                          style={{ width: `${sPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-[var(--text-muted)]">
              Blue bar = Tuition tests &middot; Gold bar = Verified school exams.
            </p>
          </section>
        )}

        {/* Results Table with Anonymized Rank */}
        <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Test / Subject</th>
                  <th className="px-5 py-3">Your Score</th>
                  <th className="px-5 py-3">Batch Avg (Anon)</th>
                  <th className="px-5 py-3">Anon Rank</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {results.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                      {r.exam_date}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium">{r.exam_title}</div>
                      <div className="text-xs text-[var(--text-muted)]">{r.subject_name}</div>
                    </td>
                    <td className="px-5 py-3 font-mono-num font-semibold">
                      {r.is_absent ? (
                        <span className="text-[var(--brand-crimson)]">ABSENT</span>
                      ) : (
                        `${r.obtained_marks ?? 0} / ${r.max_marks}`
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono-num text-xs text-[var(--text-secondary)]">
                      {r.batch_avg !== null ? `${r.batch_avg} / ${r.max_marks}` : '—'}
                    </td>
                    <td className="px-5 py-3 font-mono-num text-xs font-semibold text-[var(--brand-blue)]">
                      {!r.is_absent && r.anon_rank && r.peer_count
                        ? `#${r.anon_rank} of ${r.peer_count}`
                        : '—'}
                    </td>
                  </tr>
                ))}
                {results.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                    >
                      Published tuition test results and anonymized batch comparisons will appear
                      here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
