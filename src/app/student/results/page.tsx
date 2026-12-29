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
}

export default async function StudentResultsPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const db = getDb();

  let results: ResultRow[] = [];
  if (db) {
    // Computes anonymized numeric batch average directly inside SQL (never leaks peer names/scores)
    const res = await db
      .prepare(
        `SELECT m.id, m.examination_id, m.max_marks, m.obtained_marks, m.is_absent,
                e.title AS exam_title, e.exam_date, s.name AS subject_name,
                (SELECT ROUND(AVG(pm.obtained_marks), 1)
                 FROM student_marks pm
                 WHERE pm.examination_id = m.examination_id AND pm.is_absent = 0) AS batch_avg
         FROM student_marks m
         JOIN examinations e ON e.id = m.examination_id
         JOIN subjects s ON s.id = e.subject_id
         WHERE m.student_id = ? AND m.origin = 'TUITION' AND e.is_published = 1
         ORDER BY e.exam_date DESC`,
      )
      .bind(userId)
      .all<ResultRow>();
    results = res.results ?? [];
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Tuition Results & Analytics"
      subtitle="Your subject-wise scores and anonymized batch averages (never peers' names or individual scores)."
      navItems={STUDENT_NAV}
    >
      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Test / Subject</th>
                <th className="px-5 py-3">Your Score</th>
                <th className="px-5 py-3">Batch Avg (Anon)</th>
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
                </tr>
              ))}
              {results.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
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
    </PortalShell>
  );
}
