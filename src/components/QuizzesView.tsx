import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ListChecks,
  Loader2,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { QuizAttempt, StudyMaterial } from '../types.ts';
import { apiRequest, formatDateShort } from '../lib/api.ts';

interface QuizzesViewProps {
  materials: StudyMaterial[];
  quizzes: QuizAttempt[];
  initialMaterialId: number | null;
  isDemo: boolean;
  onQuizAdded: (quiz: QuizAttempt) => void;
  onQuizUpdated: (quiz: QuizAttempt) => void;
  onQuizDeleted: (id: number) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizzesView({
  materials,
  quizzes,
  initialMaterialId,
  isDemo,
  onQuizAdded,
  onQuizUpdated,
  onQuizDeleted,
}: QuizzesViewProps) {
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    initialMaterialId ? String(initialMaterialId) : materials[0] ? String(materials[0].id) : '',
  );
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [activeQuizId, setActiveQuizId] = useState<number | null>(quizzes[0]?.id ?? null);
  const [draftAnswers, setDraftAnswers] = useState<number[]>([]);
  const [retakeMode, setRetakeMode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialMaterialId) {
      setSelectedMaterialId(String(initialMaterialId));
    } else if (!selectedMaterialId && materials[0]) {
      setSelectedMaterialId(String(materials[0].id));
    }
  }, [initialMaterialId, materials, selectedMaterialId]);

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) ?? quizzes[0] ?? null;

  useEffect(() => {
    if (!activeQuiz) return;
    if (activeQuiz.completedAt && !retakeMode && activeQuiz.answers) {
      setDraftAnswers(activeQuiz.answers);
    } else {
      setDraftAnswers(new Array(activeQuiz.questions.length).fill(-1));
    }
  }, [activeQuiz?.id, activeQuiz?.completedAt, retakeMode]);

  const handleGenerate = async () => {
    setError(null);
    if (isDemo) {
      setError('Live AI quiz generation requires signing in with your Google account. You can retake and review the sample quizzes below.');
      return;
    }
    const materialId = Number(selectedMaterialId);
    if (!materialId) {
      setError('Please select a study material first.');
      return;
    }
    setGenerating(true);
    try {
      const res = await apiRequest<{ quiz: QuizAttempt }>('/api/ai/quiz', {
        method: 'POST',
        body: JSON.stringify({ materialId, count: questionCount }),
      });
      onQuizAdded(res.quiz);
      setActiveQuizId(res.quiz.id);
      setRetakeMode(false);
      setDraftAnswers(new Array(res.quiz.questions.length).fill(-1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (activeQuiz?.completedAt && !retakeMode) return;
    setDraftAnswers((prev) => {
      const next = [...prev];
      next[qIdx] = optIdx;
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!activeQuiz) return;
    setError(null);
    if (draftAnswers.some((a) => a < 0)) {
      setError('Please answer every question before submitting the quiz.');
      return;
    }

    if (isDemo) {
      let score = 0;
      activeQuiz.questions.forEach((q, idx) => {
        if (draftAnswers[idx] === q.correctIndex) score += 1;
      });
      const percentage = Math.round((score / activeQuiz.questions.length) * 100);
      onQuizUpdated({
        ...activeQuiz,
        answers: draftAnswers,
        score,
        percentage,
        completedAt: new Date().toISOString(),
      });
      setRetakeMode(false);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ quiz: QuizAttempt }>(
        `/api/quizzes/${activeQuiz.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers: draftAnswers }),
        },
      );
      onQuizUpdated({ ...activeQuiz, ...res.quiz });
      setRetakeMode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (isDemo) {
      setError('Sample quizzes cannot be deleted in Demo Mode.');
      return;
    }
    try {
      await apiRequest(`/api/quizzes/${id}`, { method: 'DELETE' });
      onQuizDeleted(id);
      if (activeQuizId === id) {
        const next = quizzes.find((q) => q.id !== id);
        setActiveQuizId(next?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete quiz.');
    }
  };

  const showingResults = Boolean(activeQuiz?.completedAt && !retakeMode);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] tracking-tight">
          AI Quiz Generator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Test your understanding with four-option multiple-choice questions, instant answer explanations, and saved quiz history.
        </p>
      </div>

      {/* Generator Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6">
            <label htmlFor="quiz-material" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Source Study Material
            </label>
            <select
              id="quiz-material"
              value={selectedMaterialId}
              onChange={(e) => setSelectedMaterialId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
            >
              {materials.length === 0 ? (
                <option value="">No uploaded materials yet</option>
              ) : (
                materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.subject})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="quiz-count" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Questions
            </label>
            <select
              id="quiz-count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
            >
              <option value={4}>4 questions</option>
              <option value={5}>5 questions</option>
              <option value={8}>8 questions</option>
              <option value={10}>10 questions</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating || materials.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ListChecks className="w-4 h-4" />}
              {generating ? 'Generating...' : 'Generate Quiz'}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {quizzes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <ListChecks className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#0F1E3D]">No quizzes created yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Select a document above to generate your first multiple-choice practice quiz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Quiz History List */}
          <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-semibold text-slate-500">
              Quiz History ({quizzes.length})
            </div>
            <ul className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
              {quizzes.map((q) => {
                const isActive = activeQuiz?.id === q.id;
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuizId(q.id);
                        setRetakeMode(false);
                        setError(null);
                      }}
                      className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#F5F3FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-semibold truncate ${isActive ? 'text-[#5B21B6]' : 'text-[#0F1E3D]'}`}>
                          {q.title}
                        </p>
                        {q.percentage !== null && (
                          <span
                            className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                              q.percentage >= 80
                                ? 'text-emerald-700'
                                : q.percentage >= 60
                                  ? 'text-[#0284C7]'
                                  : 'text-amber-700'
                            }`}
                          >
                            {q.percentage}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {q.subject} <span aria-hidden="true">·</span> {q.totalQuestions} questions{' '}
                        <span aria-hidden="true">·</span> {formatDateShort(q.createdAt)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Quiz Runner / Results */}
          {activeQuiz && (
            <section className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-1">
                    {activeQuiz.subject} <span aria-hidden="true">·</span> {activeQuiz.totalQuestions} multiple-choice questions
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1E3D]">
                    {activeQuiz.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {showingResults && (
                    <button
                      type="button"
                      onClick={() => {
                        setRetakeMode(true);
                        setDraftAnswers(new Array(activeQuiz.questions.length).fill(-1));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retake
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(activeQuiz.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    aria-label="Delete quiz"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Score Summary Banner */}
              {showingResults && activeQuiz.score !== null && activeQuiz.percentage !== null && (
                <div className="rounded-xl p-5 bg-[#0F1E3D] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-300 font-medium">Final Quiz Score</p>
                    <p className="font-display text-3xl font-bold tabular-nums mt-0.5">
                      {activeQuiz.score} / {activeQuiz.totalQuestions}{' '}
                      <span className="text-[#38BDF8]">({activeQuiz.percentage}%)</span>
                    </p>
                  </div>
                  <p className="text-sm text-slate-200 max-w-xs">
                    {activeQuiz.percentage >= 80
                      ? 'Strong mastery on this material. Review any missed explanation below to lock it in.'
                      : activeQuiz.percentage >= 60
                        ? 'Good foundation. Revisit the highlighted topics and try flashcards to push higher.'
                        : 'Great practice run. Focus revision on the explanations below before retaking.'}
                  </p>
                </div>
              )}

              {/* Questions */}
              <div className="space-y-6">
                {activeQuiz.questions.map((q, qIdx) => {
                  const selected = draftAnswers[qIdx] ?? -1;
                  const isCorrect = showingResults && selected === q.correctIndex;
                  return (
                    <div
                      key={qIdx}
                      className="rounded-xl border border-slate-200 p-5 space-y-4 bg-[#F7F9FC]/60"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm sm:text-[15px] font-semibold text-[#0F1E3D] leading-snug">
                          <span className="font-mono text-[#6D28D9] mr-2 tabular-nums">
                            {qIdx + 1}.
                          </span>
                          {q.question}
                        </p>
                        {showingResults && (
                          <span className="shrink-0">
                            {isCorrect ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-500" />
                            )}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = selected === optIdx;
                          const isAnswer = q.correctIndex === optIdx;
                          let style =
                            'bg-white border-slate-200 text-slate-700 hover:border-[#6D28D9]/60';
                          if (showingResults) {
                            if (isAnswer) {
                              style = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium';
                            } else if (isSelected && !isAnswer) {
                              style = 'bg-red-50 border-red-300 text-red-900';
                            } else {
                              style = 'bg-white border-slate-200 text-slate-500';
                            }
                          } else if (isSelected) {
                            style = 'bg-[#F5F3FF] border-[#6D28D9] text-[#4C1D95] font-medium';
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={showingResults}
                              onClick={() => handleSelectOption(qIdx, optIdx)}
                              className={`w-full text-left px-4 py-3 rounded-lg border text-sm flex items-start gap-3 transition-colors ${style} ${
                                showingResults ? 'cursor-default' : 'cursor-pointer'
                              }`}
                            >
                              <span className="font-mono text-xs font-bold mt-0.5 shrink-0">
                                {OPTION_LETTERS[optIdx]}.
                              </span>
                              <span className="flex-1">{opt}</span>
                              {showingResults && isAnswer && (
                                <span className="text-xs font-semibold text-emerald-700 shrink-0">Correct</span>
                              )}
                              {showingResults && isSelected && !isAnswer && (
                                <span className="text-xs font-semibold text-red-700 shrink-0">Your answer</span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {showingResults && (
                        <div className="p-3.5 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD]/60 text-xs sm:text-sm text-[#0F1E3D] leading-relaxed">
                          <span className="font-semibold">Explanation ({q.topic}): </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!showingResults && (
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-slate-500 tabular-nums">
                    {draftAnswers.filter((a) => a >= 0).length} of {activeQuiz.questions.length} answered
                  </p>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] hover:bg-[#172B54] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {submitting ? 'Grading...' : 'Submit Quiz'}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
