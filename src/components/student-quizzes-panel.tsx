'use client';

import { useCallback, useEffect, useState } from 'react';
import { Clock, Eye, HelpCircle, Maximize2, ShieldAlert } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';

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

interface ReviewQuestion {
  id: string;
  prompt: string;
  marks: number;
  selected_option_id: string | null;
  quiz_options: Array<{ id: string; label: string; is_correct: boolean; position: number }>;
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

  const [reviewTitle, setReviewTitle] = useState<string | null>(null);
  const [reviewQuestions, setReviewQuestions] = useState<ReviewQuestion[]>([]);

  const [pendingStartQuiz, setPendingStartQuiz] = useState<QuizSummary | null>(null);
  const [fullscreenWarning, setFullscreenWarning] = useState<string | null>(null);
  const [fsExitCount, setFsExitCount] = useState(0);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const exitFullscreenSafe = useCallback(() => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore browsers that block exitFullscreen.
    }
  }, []);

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
        setFullscreenWarning(null);
        setFsExitCount(0);
        exitFullscreenSafe();
        await loadQuizzes();
      } catch {
        setError('Network error while submitting quiz.');
      } finally {
        setBusy(false);
      }
    },
    [loadQuizzes, exitFullscreenSafe],
  );

  useEffect(() => {
    if (!activeAttempt || !activeQuiz || activeAttempt.submitted_at) return;
    function onFullscreenChange() {
      if (!document.fullscreenElement) {
        setFsExitCount((prev) => {
          const next = prev + 1;
          setFullscreenWarning(
            `Full-screen mode exited (warning ${next}). Stay in full-screen until you submit your quiz.`,
          );
          return next;
        });
      } else {
        setFullscreenWarning(null);
      }
    }
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [activeAttempt, activeQuiz]);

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
    setPendingStartQuiz(null);
    setFullscreenWarning(null);
    setFsExitCount(0);
    // Request fullscreen synchronously inside the user gesture; degrade gracefully if unsupported.
    try {
      const el = document.documentElement as HTMLElement & {
        requestFullscreen?: () => Promise<void>;
      };
      if (el.requestFullscreen) {
        await el.requestFullscreen().catch(() => {
          setFullscreenWarning(
            'Your browser declined full-screen mode. You may continue, and the server timer remains active.',
          );
        });
      }
    } catch {
      // Mobile browsers without Fullscreen API continue smoothly.
    }
    setBusy(true);
    setNotice(null);
    setError(null);
    setReviewTitle(null);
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

  async function loadReview(quiz: QuizSummary) {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/student/quizzes/${quiz.id}/attempt`);
    const data = (await res.json()) as {
      ok?: boolean;
      revealed?: boolean;
      error?: string;
      questions?: ReviewQuestion[];
    };
    if (!res.ok) {
      setError(data.error || 'Could not load answer review.');
      return;
    }
    if (!data.revealed) {
      setNotice('Answer key remains hidden per teacher reveal policy.');
      return;
    }
    setReviewTitle(quiz.title);
    setReviewQuestions(data.questions ?? []);
  }

  if (activeQuiz && activeAttempt) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
          <div>
            <h2 className="font-display text-xl font-extrabold">{activeQuiz.title}</h2>
            {activeQuiz.instructions && (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{activeQuiz.instructions}</p>
            )}
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-gold)]/50 bg-[var(--brand-gold-soft)] px-4 py-2 font-mono-num text-sm font-bold text-[var(--brand-gold)]">
            <Clock className="h-4 w-4" aria-hidden="true" />
            {formatCountdown(msLeft)}
          </div>
        </div>

        {error && <AlertBanner tone="error">{error}</AlertBanner>}

        {fullscreenWarning && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--status-warn)]/40 bg-[var(--status-warn-soft)] px-4 py-3 text-xs text-[var(--status-warn)]"
          >
            <span className="flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              {fullscreenWarning}
              {fsExitCount > 0 ? ` (${fsExitCount} exit${fsExitCount === 1 ? '' : 's'})` : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                void document.documentElement.requestFullscreen?.().catch(() => {});
              }}
              className="portal-btn h-8 border border-[var(--status-warn)]/45 bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Re-enter Full Screen
            </button>
          </div>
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
                className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)] p-5"
              >
                <p className="font-semibold text-[var(--text-primary)]">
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
                          aria-pressed={selected}
                          className={`btn-press min-h-11 rounded-lg border px-3.5 py-2 text-left text-sm ${
                            selected
                              ? 'border-[var(--brand-blue)] bg-[var(--brand-blue-soft)] font-bold text-[var(--accent)]'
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
            className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--accent-btn)] px-6 text-sm font-bold text-[var(--accent-btn-fg)] disabled:opacity-50"
          >
            {busy ? 'Submitting…' : 'Submit Quiz'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      {notice && <AlertBanner tone="success">{notice}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {reviewTitle && (
        <section className="space-y-4 rounded-xl border border-[var(--brand-blue)]/40 bg-[var(--bg-canvas)] p-5">
          <div className="flex items-center justify-between border-b border-[var(--border-rule)] pb-3">
            <h3 className="font-display text-base font-extrabold">
              Answer Key Review — {reviewTitle}
            </h3>
            <button
              type="button"
              onClick={() => setReviewTitle(null)}
              className="text-xs font-bold text-[var(--text-secondary)] hover:underline"
            >
              Close Review
            </button>
          </div>
          <ol className="space-y-3">
            {reviewQuestions.map((q, idx) => (
              <li
                key={q.id}
                className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 text-sm"
              >
                <p className="font-semibold">
                  {idx + 1}. {q.prompt}
                </p>
                <ul className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
                  {q.quiz_options.map((opt) => {
                    const chosen = q.selected_option_id === opt.id;
                    return (
                      <li
                        key={opt.id}
                        className={`rounded-md border px-2.5 py-1.5 ${
                          opt.is_correct
                            ? 'border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)] font-bold text-[var(--status-ok)]'
                            : chosen
                              ? 'border-[var(--brand-crimson)]/40 bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                              : 'border-[var(--border-rule)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt.is_correct ? '✓ ' : chosen ? '✕ ' : '• '}
                        {opt.label}
                        {chosen ? ' (Your answer)' : ''}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}

      {quizzes.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No published quizzes yet"
          description="Published quizzes for your batch appear here. Correct answers remain hidden per teacher reveal policy (default: after deadline)."
        />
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
                  <p className="font-display text-base font-bold text-[var(--text-primary)]">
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

                <div className="flex flex-wrap items-center gap-2">
                  {submitted ? (
                    <>
                      <Badge tone="green" mono>
                        {canRevealScore
                          ? `Score: ${attempt?.score ?? 0} / ${attempt?.max_score ?? 0}`
                          : 'Submitted'}
                      </Badge>
                      {canRevealScore && (
                        <button
                          type="button"
                          onClick={() => void loadReview(qz)}
                          className="btn-press inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Answer Key
                        </button>
                      )}
                    </>
                  ) : notOpen ? (
                    <Badge tone="neutral" mono>
                      Opens soon
                    </Badge>
                  ) : closed ? (
                    <Badge tone="crimson" mono>
                      Closed
                    </Badge>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPendingStartQuiz(qz)}
                      className="btn-press inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-btn)] px-4 text-xs font-medium text-[var(--accent-btn-fg)] disabled:opacity-50"
                    >
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {attempt ? 'Resume Quiz' : 'Start Quiz'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingStartQuiz)}
        title={
          pendingStartQuiz ? `Start "${pendingStartQuiz.title}" in Full Screen?` : 'Start Quiz?'
        }
        description={
          pendingStartQuiz
            ? `This ${pendingStartQuiz.duration_minutes}-minute assessment runs in full-screen mode with a server-enforced timer. Exiting full screen records a warning. Full-screen mode helps keep focus but cannot guarantee blocking screenshots or external devices.`
            : ''
        }
        confirmLabel="Enter Full Screen & Start"
        cancelLabel="Cancel"
        tone="primary"
        loading={busy}
        onCancel={() => setPendingStartQuiz(null)}
        onConfirm={() => {
          if (pendingStartQuiz) void startQuiz(pendingStartQuiz);
        }}
      />
    </div>
  );
}
