'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface OptionItem {
  id: string;
  code?: string;
  name: string;
}

interface QuizRow {
  id: string;
  title: string;
  duration_minutes: number;
  opens_at: string;
  closes_at: string;
  reveal_policy: string;
  status: string;
  subjects: { name: string } | null;
}

interface QuizQuestionRow {
  id: string;
  prompt: string;
  marks: number;
  position: number;
  quiz_options: Array<{ id: string; label: string; is_correct: boolean; position: number }>;
}

function defaultIsoOffset(hoursFromNow: number) {
  const d = new Date(Date.now() + hoursFromNow * 3_600_000);
  return d.toISOString().slice(0, 16);
}

export function StaffQuizzesPanel() {
  const [batches, setBatches] = useState<OptionItem[]>([]);
  const [subjects, setSubjects] = useState<OptionItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizRow[]>([]);

  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [opensAt, setOpensAt] = useState(() => defaultIsoOffset(0));
  const [closesAt, setClosesAt] = useState(() => defaultIsoOffset(48));
  const [revealPolicy, setRevealPolicy] = useState<'IMMEDIATE' | 'AFTER_DEADLINE' | 'NEVER'>(
    'AFTER_DEADLINE',
  );
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');

  const [selectedQuiz, setSelectedQuiz] = useState<QuizRow | null>(null);
  const [questions, setQuestions] = useState<QuizQuestionRow[]>([]);
  const [resultsQuiz, setResultsQuiz] = useState<QuizRow | null>(null);
  const [submissions, setSubmissions] = useState<
    Array<{
      id: string;
      attempt_no: number;
      submitted_at: string | null;
      started_at: string;
      score: number | null;
      max_score: number | null;
      admission_no: string;
      student_name: string;
    }>
  >([]);
  const [questionStats, setQuestionStats] = useState<
    Array<{
      id: string;
      prompt: string;
      marks: number;
      response_count: number;
      correct_count: number;
      accuracy_pct: number | null;
    }>
  >([]);
  const [prompt, setPrompt] = useState('');
  const [marks, setMarks] = useState(1);
  const [optLabels, setOptLabels] = useState(['', '', '', '']);
  const [correctIdx, setCorrectIdx] = useState(0);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [oRes, qRes] = await Promise.all([
      fetch('/api/catalog/options'),
      fetch('/api/staff/quizzes'),
    ]);
    const oJson = (await oRes.json()) as {
      ok?: boolean;
      batches?: OptionItem[];
      subjects?: OptionItem[];
    };
    const qJson = (await qRes.json()) as { ok?: boolean; quizzes?: QuizRow[] };

    if (oJson.ok) {
      const nextBatches = oJson.batches ?? [];
      const nextSubjects = oJson.subjects ?? [];
      setBatches(nextBatches);
      setSubjects(nextSubjects);
      if (!batchId && nextBatches[0]) setBatchId(nextBatches[0].id);
      if (!subjectId && nextSubjects[0]) setSubjectId(nextSubjects[0].id);
    }
    if (qJson.ok && qJson.quizzes) {
      setQuizzes(qJson.quizzes);
    }
  }, [batchId, subjectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadQuestions = useCallback(async (quizId: string) => {
    const res = await fetch(`/api/staff/quizzes/${quizId}/questions`);
    const data = (await res.json()) as { ok?: boolean; questions?: QuizQuestionRow[] };
    if (data.ok && data.questions) {
      setQuestions(data.questions);
    }
  }, []);

  const loadResults = useCallback(async (quizId: string) => {
    setError(null);
    const res = await fetch(`/api/staff/quizzes/${quizId}/results`);
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      submissions?: typeof submissions;
      questionStats?: typeof questionStats;
    };
    if (!res.ok) {
      setError(data.error || 'Could not load quiz results.');
      return;
    }
    setSubmissions(data.submissions ?? []);
    setQuestionStats(data.questionStats ?? []);
  }, []);

  async function handleCreateQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch('/api/staff/quizzes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        instructions: instructions || undefined,
        batch_id: batchId,
        subject_id: subjectId,
        duration_minutes: durationMinutes,
        opens_at: new Date(opensAt).toISOString(),
        closes_at: new Date(closesAt).toISOString(),
        reveal_policy: revealPolicy,
        status,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string; quiz?: QuizRow };
    if (!res.ok) {
      setError(data.error || 'Could not create quiz.');
      return;
    }
    setNotice(`Created quiz "${title}". Now add MCQ questions below.`);
    setTitle('');
    setInstructions('');
    await loadAll();
    if (data.quiz) {
      setSelectedQuiz(data.quiz);
      void loadQuestions(data.quiz.id);
    }
  }

  async function handleAddQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedQuiz) return;
    setNotice(null);
    setError(null);

    const options = optLabels
      .map((label, idx) => ({ label: label.trim(), is_correct: idx === correctIdx }))
      .filter((o) => o.label.length > 0);

    if (options.length < 2) {
      setError('Enter at least 2 answer options.');
      return;
    }
    if (!options.some((o) => o.is_correct)) {
      setError('Choose a non-empty option as the correct answer.');
      return;
    }

    const res = await fetch(`/api/staff/quizzes/${selectedQuiz.id}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, marks, options }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not add question.');
      return;
    }
    setNotice('Added MCQ question.');
    setPrompt('');
    setOptLabels(['', '', '', '']);
    setCorrectIdx(0);
    await loadQuestions(selectedQuiz.id);
  }

  return (
    <div className="space-y-8">
      {notice && (
        <p className="rounded bg-[var(--status-ok-soft)] px-4 py-2 text-sm text-[var(--status-ok)]">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded bg-[var(--brand-crimson-soft)] px-4 py-2 text-sm text-[var(--brand-crimson)]">
          {error}
        </p>
      )}

      <form
        onSubmit={handleCreateQuiz}
        className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-lg font-semibold">Create Objective Quiz</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Quiz title (e.g., Optics Quick Check)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
          <select
            required
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {batches.length === 0 && <option value="">No batches</option>}
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
          <select
            required
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          >
            {subjects.length === 0 && <option value="">No subjects</option>}
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <input
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Instructions shown to students (optional)"
          className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
        />

        <div className="grid gap-3 sm:grid-cols-5">
          <input
            type="number"
            min={5}
            max={240}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            placeholder="Mins"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            type="datetime-local"
            required
            value={opensAt}
            onChange={(e) => setOpensAt(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 font-mono-num text-xs"
          />
          <input
            type="datetime-local"
            required
            value={closesAt}
            onChange={(e) => setClosesAt(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 font-mono-num text-xs"
          />
          <select
            value={revealPolicy}
            onChange={(e) => setRevealPolicy(e.target.value as typeof revealPolicy)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
          >
            <option value="AFTER_DEADLINE">Reveal: After Deadline</option>
            <option value="IMMEDIATE">Reveal: Immediate</option>
            <option value="NEVER">Reveal: Never</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
          >
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={!batchId || !subjectId}
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
        >
          Create Quiz
        </button>
      </form>

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">Quizzes ({quizzes.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Title</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Policy / Status</th>
                <th className="px-5 py-3">Questions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {quizzes.map((qz) => (
                <tr key={qz.id}>
                  <td className="px-5 py-3 font-medium">{qz.title}</td>
                  <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">
                    {qz.subjects?.name ?? '—'}
                  </td>
                  <td className="px-5 py-3 font-mono-num text-xs">{qz.duration_minutes} min</td>
                  <td className="px-5 py-3 font-mono-num text-xs">
                    {qz.reveal_policy} &middot; {qz.status}
                  </td>
                  <td className="flex flex-wrap gap-1.5 px-5 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setResultsQuiz(null);
                        setSelectedQuiz(qz);
                        void loadQuestions(qz.id);
                      }}
                      className="rounded border border-[var(--border-strong)] px-3 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      Questions
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuiz(null);
                        setResultsQuiz(qz);
                        void loadResults(qz.id);
                      }}
                      className="rounded border border-[var(--brand-blue)]/40 px-3 py-1 text-xs font-medium text-[var(--brand-blue)] hover:bg-[var(--brand-blue-soft)]"
                    >
                      Results
                    </button>
                  </td>
                </tr>
              ))}
              {quizzes.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    No quizzes created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedQuiz && (
        <section className="space-y-6 rounded-lg border border-[var(--brand-blue)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Questions — {selectedQuiz.title}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Correct answer flags are never sent to student clients.
              </p>
            </div>
            <span className="font-mono-num text-xs text-[var(--text-secondary)]">
              {questions.length} question(s)
            </span>
          </div>

          <form onSubmit={handleAddQuestion} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <input
                required
                minLength={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Question prompt"
                className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
              />
              <input
                type="number"
                min={0.5}
                max={100}
                step="0.5"
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
                placeholder="Marks"
                className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {optLabels.map((label, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-md border border-[var(--border-rule)] px-3 py-1.5"
                >
                  <input
                    type="radio"
                    name="correct_option"
                    checked={correctIdx === idx}
                    onChange={() => setCorrectIdx(idx)}
                    aria-label={`Mark option ${idx + 1} correct`}
                  />
                  <input
                    value={label}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOptLabels((prev) => prev.map((x, i) => (i === idx ? val : x)));
                    }}
                    placeholder={`Option ${idx + 1}${idx < 2 ? ' (required)' : ' (optional)'}`}
                    className="h-9 flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-md bg-[var(--brand-blue)] px-4 text-xs font-semibold text-white dark:text-[#0d131c]"
            >
              Add Question
            </button>
          </form>

          {questions.length > 0 && (
            <ol className="space-y-3 border-t border-[var(--border-rule)] pt-4">
              {questions.map((q, idx) => (
                <li
                  key={q.id}
                  className="rounded-md border border-[var(--border-rule)] bg-[var(--bg-subtle)] p-4 text-sm"
                >
                  <p className="font-medium">
                    {idx + 1}. {q.prompt}{' '}
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      ({q.marks} mk)
                    </span>
                  </p>
                  <ul className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
                    {[...(q.quiz_options ?? [])]
                      .sort((a, b) => a.position - b.position)
                      .map((opt) => (
                        <li
                          key={opt.id}
                          className={
                            opt.is_correct
                              ? 'font-semibold text-[var(--status-ok)]'
                              : 'text-[var(--text-secondary)]'
                          }
                        >
                          {opt.is_correct ? '✓ ' : '• '}
                          {opt.label}
                        </li>
                      ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
      {resultsQuiz && (
        <section className="space-y-6 rounded-lg border border-[var(--brand-gold)]/60 bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Results &amp; Accuracy — {resultsQuiz.title}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Student submission scores and per-question accuracy breakdown.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setResultsQuiz(null)}
              className="text-xs font-medium text-[var(--text-secondary)] underline"
            >
              Close
            </button>
          </div>

          <div className="overflow-x-auto rounded border border-[var(--border-rule)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Attempt</th>
                  <th className="px-4 py-2.5">Score</th>
                  <th className="px-4 py-2.5">Submitted (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-rule)]">
                {submissions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-4 py-2.5">
                      <span className="font-medium">{sub.student_name}</span>{' '}
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        ({sub.admission_no})
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono-num text-xs">#{sub.attempt_no}</td>
                    <td className="px-4 py-2.5 font-mono-num text-xs font-semibold">
                      {sub.submitted_at
                        ? `${sub.score ?? 0} / ${sub.max_score ?? 0}`
                        : 'In progress'}
                    </td>
                    <td className="px-4 py-2.5 font-mono-num text-xs text-[var(--text-muted)]">
                      {sub.submitted_at
                        ? new Date(sub.submitted_at).toLocaleString('en-IN', {
                            timeZone: 'Asia/Kolkata',
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
                {submissions.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-5 text-center text-xs text-[var(--text-muted)]"
                    >
                      No student submissions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {questionStats.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">
                Question-Level Accuracy
              </h3>
              <ul className="space-y-2">
                {questionStats.map((qs, idx) => (
                  <li
                    key={qs.id}
                    className="rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[var(--text-primary)]">
                        {idx + 1}. {qs.prompt}
                      </span>
                      <span className="font-mono-num font-semibold">
                        {qs.accuracy_pct !== null
                          ? `${qs.accuracy_pct}% (${qs.correct_count}/${qs.response_count})`
                          : 'No responses'}
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border-rule)]">
                      <div
                        className="h-full rounded-full bg-[var(--status-ok)]"
                        style={{ width: `${qs.accuracy_pct ?? 0}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
