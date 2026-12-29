import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface ResultRow {
  id: string;
  examination_id: string;
  max_marks: number;
  obtained_marks: number | null;
  is_absent: boolean;
  examinations: {
    title: string;
    exam_date: string;
    pass_marks: number | null;
    is_published: boolean;
    subjects: { name: string } | null;
  } | null;
}

export default async function StudentResultsPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const supabase = await createSupabaseServerClient();

  let results: ResultRow[] = [];
  const avgByExam = new Map<string, number>();

  if (supabase) {
    const { data } = await supabase
      .from('student_marks')
      .select(
        'id, examination_id, max_marks, obtained_marks, is_absent, examinations(title, exam_date, pass_marks, is_published, subjects(name))',
      )
      .eq('student_id', userId)
      .eq('origin', 'TUITION')
      .order('created_at', { ascending: false });

    results = ((data as unknown as ResultRow[] | null) ?? []).filter(
      (r) => r.examinations?.is_published,
    );

    // Compute anonymized numeric batch average server-side (never exposes peer names or scores)
    const examIds = Array.from(new Set(results.map((r) => r.examination_id)));
    const admin = createSupabaseAdminClient();
    if (admin && examIds.length > 0) {
      const { data: peerMarks } = await admin
        .from('student_marks')
        .select('examination_id, obtained_marks')
        .in('examination_id', examIds)
        .eq('is_absent', false);

      const sums = new Map<string, { total: number; count: number }>();
      for (const pm of peerMarks ?? []) {
        if (pm.obtained_marks === null) continue;
        const cur = sums.get(pm.examination_id) ?? { total: 0, count: 0 };
        cur.total += Number(pm.obtained_marks);
        cur.count += 1;
        sums.set(pm.examination_id, cur);
      }
      for (const [examId, s] of sums.entries()) {
        if (s.count > 0) {
          avgByExam.set(examId, Math.round((s.total / s.count) * 10) / 10);
        }
      }
    }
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
              {results.map((r) => {
                const avg = avgByExam.get(r.examination_id);
                return (
                  <tr key={r.id}>
                    <td className="px-5 py-3 font-mono-num text-xs whitespace-nowrap">
                      {r.examinations?.exam_date ?? '—'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium">{r.examinations?.title ?? '—'}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {r.examinations?.subjects?.name ?? ''}
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono-num font-semibold">
                      {r.is_absent ? (
                        <span className="text-[var(--brand-crimson)]">ABSENT</span>
                      ) : (
                        `${r.obtained_marks ?? 0} / ${r.max_marks}`
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono-num text-xs text-[var(--text-secondary)]">
                      {avg !== undefined ? `${avg} / ${r.max_marks}` : '—'}
                    </td>
                  </tr>
                );
              })}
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
