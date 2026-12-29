'use client';

import { useCallback, useEffect, useState } from 'react';

interface QuizSummary {
  id: string;
  title: string;
  instructions: string | null;
  duration_minutes: number;
  opens_at: string;
  closes_at: string;
  reveal_policy: string;
  subjects: { name: string } | null;
}

interface QuizAttempt {
  id: string;
  quiz_id: string;
  attempt_no: number;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  score: number | null;
  max_score: number | null;
}

interface QuizQuestion {
  id: string;
  prompt: string;
  marks: number;
  position: number;
  quiz_options: Array<{ id: string; label: string; position: number }>;
}

function formatCountdown(msLeft: number): string {
  const totalSec = Math.max(0, Math.floor(msLeft / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudentQuizzesPanel() {
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  const [activeQuiz, setActiveQuiz] = useState<QuizSummary | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<QuizAttempt | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [msLeft, setMsLeft] = useState<number>(0);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadQuizzes = useCallback(async () => {
    const res = await fetch('/api/student/quizzes');
    const data = (await res.json()) as {
      ok?: boolean;
      quizzes?: QuizSummary[];
      attempts?: QuizAttempt[];
      error?: string;
    };
    if (data.ok) {
      setQuizzes(data.quizzes ?? []);
      setAttempts(data.attempts ?? []);
    } else if (!res.ok) {
      setError(data.error || 'Could not load quizzes.');
    }
  }, []);

  useEffect(() => {
    void loadQuizzes();
  }, [loadQuizzes]);

  const submitAttempt = useCallback(
    async (quizId: string, attemptId: string) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/student/quizzes/${quizId}/attempt`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'SUBMIT', attempt_id: attemptId }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          attempt?: QuizAttempt;
          revealPolicy?: string;
        };
        if (!res.ok) {
          setError(data.error || 'Could not submit quiz.');
          return;
        }
        const scoreMsg =
          data.revealPolicy === 'IMMEDIATE' && data.attempt
            ? `Quiz submitted! Score: ${data.attempt.score ?? 0} / ${data.attempt.max_score ?? 0}.`
            : `Quiz submitted! Results follow the "${data.revealPolicy ?? 'AFTER_DEADLINE'}" reveal policy.`;
        setNotice(scoreMsg);
        setActiveQuiz(null);
        setActiveAttempt(null);
        setQuestions([]);
        setAnswers({});
        await loadQuizzes();
      } catch {
        setError('Network error while submitting quiz.');
      } finally {
        setBusy(false);
      }
    },
    [loadQuizzes],
  );

  useEffect(() => {
    if (!activeAttempt || !activeQuiz || activeAttempt.submitted_at) return;
    const expiresMs = new Date(activeAttempt.expires_at).getTime();

    const tick = () => {
      const remaining = expiresMs - Date.now();
      setMsLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        void submitAttempt(activeQuiz.id, activeAttempt.id);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeAttempt, activeQuiz, submitAttempt]);

  async function startQuiz(quiz: QuizSummary) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/student/quizzes/${quiz.id}/attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'START' }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        attempt?: QuizAttempt;
        questions?: QuizQuestion[];
        savedResponses?: Array<{ question_id: string; selected_option_id: string | null }>;
      };
      if (!res.ok || !data.attempt) {
        setError(data.error || 'Could not start quiz.');
        return;
      }
      const nextAnswers: Record<string, string> = {};
      for (const s of data.savedResponses ?? []) {
        if (s.selected_option_id) nextAnswers[s.question_id] = s.selected_option_id;
      }
      setActiveQuiz(quiz);
      setActiveAttempt(data.attempt);
      setQuestions(data.questions ?? []);
      setAnswers(nextAnswers);
      setMsLeft(Math.max(0, new Date(data.attempt.expires_at).getTime() - Date.now()));
    } catch {
      setError('Network error while starting quiz.');
    } finally {
      setBusy(false);
    }
  }

  async function saveAnswer(questionId: string, optionId: string) {
    if (!activeQuiz || !activeAttempt) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    const res = await fetch(`/api/student/quizzes/${activeQuiz.id}/attempt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SAVE',
        attempt_id: activeAttempt.id,
        question_id: questionId,
        selected_option_id: optionId,
      }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error || 'Could not auto-save answer.');
    }
  }

  if (activeQuiz && activeAttempt) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold">{activeQuiz.title}</h2>
            {activeQuiz.instructions && (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{activeQuiz.instructions}</p>
            )}
          </div>
          <div className="rounded-md border border-[var(--brand-gold)] bg-[var(--brand-gold-soft)] px-4 py-2 font-mono-num text-sm font-semibold text-[var(--brand-gold)]">
            Time left: {formatCountdown(msLeft)}
          </div>
        </div>

        {error && (
          <p className="rounded bg-[var(--brand-crimson-soft)] px-4 py-2 text-sm text-[var(--brand-crimson)]">
            {error}
          </p>
        )}

        {questions.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            This quiz has no questions published yet.
          </p>
        ) : (
          <ol className="space-y-5">
            {questions.map((q, idx) => (
              <li
                key={q.id}
                className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-canvas)] p-5"
              >
                <p className="font-medium text-[var(--text-primary)]">
                  {idx + 1}. {q.prompt}{' '}
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    ({q.marks} mk)
                  </span>
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[...(q.quiz_options ?? [])]
                    .sort((a, b) => a.position - b.position)
                    .map((opt) => {
                      const selected = answers[q.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => void saveAnswer(q.id, opt.id)}
                          className={`min-h-11 rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                            selected
                              ? 'border-[var(--brand-blue)] bg-[var(--brand-blue-soft)] font-semibold text-[var(--brand-blue)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
          <p className="text-xs text-[var(--text-muted)]">
            Answers save automatically when you select an option.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void submitAttempt(activeQuiz.id, activeAttempt.id)}
            className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-6 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
          >
            {busy ? 'Submitting…' : 'Submit Quiz'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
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

      {quizzes.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">
          No published quizzes are assigned to your batch right now. Correct answers stay hidden per
          quiz policy (default: revealed after the deadline).
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-rule)]">
          {quizzes.map((qz) => {
            const attempt = attempts.find((a) => a.quiz_id === qz.id);
            const submitted = Boolean(attempt?.submitted_at);
            const now = Date.now();
            const closed = now > new Date(qz.closes_at).getTime();
            const notOpen = now < new Date(qz.opens_at).getTime();
            const canRevealScore =
              submitted &&
              (qz.reveal_policy === 'IMMEDIATE' ||
                (qz.reveal_policy === 'AFTER_DEADLINE' && closed));

            return (
              <div
                key={qz.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="font-display text-base font-semibold text-[var(--text-primary)]">
                    {qz.title}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {qz.subjects?.name ?? 'Subject'} &middot; {qz.duration_minutes} mins &middot;
                    Closes{' '}
                    <span className="font-mono-num">
                      {new Date(qz.closes_at).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                      })}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {submitted ? (
                    <span className="rounded bg-[var(--status-ok-soft)] px-3 py-1 font-mono-num text-xs font-medium text-[var(--status-ok)]">
                      {canRevealScore
                        ? `Score: ${attempt?.score ?? 0} / ${attempt?.max_score ?? 0}`
                        : 'Submitted'}
                    </span>
                  ) : notOpen ? (
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      Opens soon
                    </span>
                  ) : closed ? (
                    <span className="font-mono-num text-xs text-[var(--brand-crimson)]">
                      Closed
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void startQuiz(qz)}
                      className="inline-flex h-10 items-center rounded-md bg-[var(--brand-blue)] px-4 text-xs font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
                    >
                      {attempt ? 'Resume Quiz' : 'Start Quiz'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
