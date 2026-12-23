import { useMemo, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  Check,
  Clock,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import type { StudyPlan, StudyTask } from '../types.ts';
import { apiRequest, formatDateShort } from '../lib/api.ts';

interface PlannerViewProps {
  plans: StudyPlan[];
  isDemo: boolean;
  onPlanAdded: (plan: StudyPlan) => void;
  onPlanDeleted: (id: number) => void;
  onToggleTask: (taskId: number, completed: boolean) => Promise<void>;
}

interface SubjectRowDraft {
  subject: string;
  topicsText: string;
  examDate: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

function defaultFutureDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function PlannerView({
  plans,
  isDemo,
  onPlanAdded,
  onPlanDeleted,
  onToggleTask,
}: PlannerViewProps) {
  const [title, setTitle] = useState('Final Exam Study Timetable');
  const [dailyHours, setDailyHours] = useState(2);
  const [rows, setRows] = useState<SubjectRowDraft[]>([
    {
      subject: '',
      topicsText: '',
      examDate: defaultFutureDate(7),
      difficulty: 'medium',
    },
  ]);
  const [activePlanId, setActivePlanId] = useState<number | null>(plans[0]?.id ?? null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(plans.length === 0);

  const activePlan = plans.find((p) => p.id === activePlanId) ?? plans[0] ?? null;

  const groupedTasks = useMemo(() => {
    if (!activePlan) return [];
    const map = new Map<string, StudyTask[]>();
    activePlan.tasks.forEach((t) => {
      const arr = map.get(t.studyDate) ?? [];
      arr.push(t);
      map.set(t.studyDate, arr);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [activePlan]);

  const progressStats = useMemo(() => {
    if (!activePlan || activePlan.tasks.length === 0) {
      return { completed: 0, total: 0, pct: 0 };
    }
    const completed = activePlan.tasks.filter((t) => t.completed).length;
    return {
      completed,
      total: activePlan.tasks.length,
      pct: Math.round((completed / activePlan.tasks.length) * 100),
    };
  }, [activePlan]);

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      { subject: '', topicsText: '', examDate: defaultFutureDate(10), difficulty: 'medium' },
    ]);
  };

  const handleRemoveRow = (idx: number) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleGeneratePlan = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isDemo) {
      setError('Live AI study plan generation requires signing in with your Google account. You can check off tasks in the sample timetable below.');
      return;
    }

    const formattedSubjects = rows
      .map((r) => ({
        subject: r.subject.trim(),
        topics: r.topicsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        examDate: r.examDate,
        difficulty: r.difficulty,
      }))
      .filter((r) => r.subject.length > 0 && r.topics.length > 0);

    if (formattedSubjects.length === 0) {
      setError('Please enter at least one subject with comma-separated topics.');
      return;
    }

    setGenerating(true);
    try {
      const res = await apiRequest<{ plan: StudyPlan }>('/api/ai/study-plan', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim() || 'Study Timetable',
          dailyHours,
          subjects: formattedSubjects,
        }),
      });
      onPlanAdded(res.plan);
      setActivePlanId(res.plan.id);
      setShowBuilder(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate study timetable.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeletePlan = async (id: number) => {
    if (isDemo) {
      setError('Sample study plans cannot be deleted in Demo Mode.');
      return;
    }
    try {
      await apiRequest(`/api/plans/${id}`, { method: 'DELETE' });
      onPlanDeleted(id);
      if (activePlanId === id) {
        const next = plans.find((p) => p.id !== id);
        setActivePlanId(next?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete study plan.');
    }
  };

  const sessionTypeLabel = (type: StudyTask['sessionType']) => {
    switch (type) {
      case 'practice':
        return 'Practice';
      case 'review':
        return 'Review';
      case 'quiz':
        return 'Self-Quiz';
      default:
        return 'Study';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] tracking-tight">
            Personalised Study Planner
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Add your subjects, topics, and exam dates to break big syllabi into manageable daily study sessions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowBuilder((s) => !s)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showBuilder ? 'Hide Planner Form' : 'New Study Plan'}
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* AI Timetable Builder Form */}
      {showBuilder && (
        <form onSubmit={handleGeneratePlan} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <label htmlFor="plan-title" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
                Study Plan Name
              </label>
              <input
                id="plan-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Semester 2 Midterm Prep"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="daily-hours" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
                Daily Study Hours
              </label>
              <select
                id="daily-hours"
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
              >
                {[1, 2, 3, 4, 5, 6].map((h) => (
                  <option key={h} value={h}>
                    {h} hour{h === 1 ? '' : 's'} / day
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F1E3D]">Subjects, Topics &amp; Exam Dates</span>
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Subject
              </button>
            </div>

            {rows.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 items-end"
              >
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
                  <input
                    type="text"
                    value={row.subject}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, subject: e.target.value } : item)),
                      )
                    }
                    placeholder="e.g., Data Structures"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Topics (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={row.topicsText}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, topicsText: e.target.value } : item)),
                      )
                    }
                    placeholder="Trees, Graphs, Dynamic Programming"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Exam Date</label>
                  <input
                    type="date"
                    value={row.examDate}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, examDate: e.target.value } : item)),
                      )
                    }
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Difficulty</label>
                  <select
                    value={row.difficulty}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, difficulty: e.target.value as SubjectRowDraft['difficulty'] }
                            : item,
                        ),
                      )
                    }
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="easy">Light</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div className="md:col-span-1 flex justify-end">
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(idx)}
                      className="p-2 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                      aria-label="Remove subject row"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] hover:bg-[#172B54] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarDays className="w-4 h-4" />}
              {generating ? 'Building timetable...' : 'Generate Daily Timetable'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Plans */}
      {plans.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#0F1E3D]">No study plans yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Fill out the subjects and exam dates above to generate your first daily timetable.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Plan selector tabs if multiple */}
          {plans.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePlanId(p.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                    activePlan?.id === p.id
                      ? 'bg-[#0F1E3D] border-[#0F1E3D] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-[#0F1E3D]'
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}

          {activePlan && (
            <div className="space-y-6">
              {/* Plan Summary & Progress */}
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F1E3D]">
                      {activePlan.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
                      {activePlan.overview}
                    </p>
                    <p className="text-xs text-slate-500 mt-2">
                      {activePlan.subjects.length} subjects <span aria-hidden="true">·</span>{' '}
                      <span className="tabular-nums">{activePlan.dailyHours} hrs/day</span>{' '}
                      <span aria-hidden="true">·</span>{' '}
                      <span className="tabular-nums">{progressStats.completed}/{progressStats.total} tasks complete</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-display text-2xl font-bold text-[#6D28D9] tabular-nums">
                      {progressStats.pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(activePlan.id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                      aria-label="Delete study plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#6D28D9] transition-all duration-300"
                    style={{ width: `${progressStats.pct}%` }}
                  />
                </div>
              </div>

              {/* Daily Timetable Grid */}
              <div className="space-y-4">
                {groupedTasks.map(([date, tasks]) => (
                  <section key={date} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-6 py-3.5 bg-[#F7F9FC] border-b border-slate-200 flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-[#0F1E3D] tabular-nums">
                        {formatDateShort(date)} · {date}
                      </h3>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {tasks.reduce((sum, t) => sum + t.durationMinutes, 0)} min total
                      </span>
                    </div>

                    <ul className="divide-y divide-slate-100">
                      {tasks.map((task) => (
                        <li
                          key={task.id}
                          className="px-6 py-4 flex items-start gap-3.5 hover:bg-slate-50/70 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id, !task.completed)}
                            aria-label={`Mark "${task.title}" ${task.completed ? 'incomplete' : 'complete'}`}
                            className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              task.completed
                                ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                                : 'bg-white border-slate-300 hover:border-[#6D28D9]'
                            }`}
                          >
                            {task.completed && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p
                                className={`text-sm font-semibold ${
                                  task.completed ? 'line-through text-slate-400' : 'text-[#0F1E3D]'
                                }`}
                              >
                                {task.title}
                              </p>
                              <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-mono tabular-nums">
                                <Clock className="w-3.5 h-3.5" />
                                {task.durationMinutes} min
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {task.description}
                            </p>
                            <p className="text-xs text-slate-500 mt-1.5">
                              <span className="font-medium text-[#0284C7]">{task.subject}</span>{' '}
                              <span aria-hidden="true">·</span> {task.topic}{' '}
                              <span aria-hidden="true">·</span> {sessionTypeLabel(task.sessionType)}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
