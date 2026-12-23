import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Check,
  FileText,
  Layers,
  ListChecks,
  Upload,
} from 'lucide-react';
import type { DashboardData, StudyMaterial } from '../types.ts';
import { formatBytes, formatDateShort } from '../lib/api.ts';

export type WorkspaceTab =
  | 'overview'
  | 'materials'
  | 'summaries'
  | 'flashcards'
  | 'quizzes'
  | 'planner'
  | 'analytics';

interface OverviewViewProps {
  data: DashboardData;
  userName: string;
  isDemo: boolean;
  onNavigate: (tab: WorkspaceTab) => void;
  onToggleTask: (taskId: number, completed: boolean) => Promise<void>;
  onQuickGenerate: (tab: 'summaries' | 'flashcards' | 'quizzes', material: StudyMaterial) => void;
}

export function OverviewView({
  data,
  userName,
  isDemo,
  onNavigate,
  onToggleTask,
  onQuickGenerate,
}: OverviewViewProps) {
  const { stats, upcomingTasks, recentMaterials, recentQuizzes } = data;

  const statItems = [
    {
      label: 'Study Materials',
      value: stats.totalMaterials,
      detail: 'PDF, DOCX & TXT uploaded',
      icon: FileText,
      color: 'text-[#0F1E3D]',
      bg: 'bg-slate-100',
      tab: 'materials' as WorkspaceTab,
    },
    {
      label: 'Summaries Created',
      value: stats.totalSummaries,
      detail: 'Short & detailed study guides',
      icon: BookOpen,
      color: 'text-[#6D28D9]',
      bg: 'bg-[#EDE9FE]',
      tab: 'summaries' as WorkspaceTab,
    },
    {
      label: 'Flashcards Created',
      value: stats.totalFlashcards,
      detail: `${stats.flashcardsMastered} known · ${stats.flashcardsReview} revision`,
      icon: Layers,
      color: 'text-[#0284C7]',
      bg: 'bg-[#E0F2FE]',
      tab: 'flashcards' as WorkspaceTab,
    },
    {
      label: 'Average Quiz Score',
      value: stats.averageQuizScore !== null ? `${stats.averageQuizScore}%` : '—',
      detail: `${stats.quizzesCompleted} quiz${stats.quizzesCompleted === 1 ? '' : 'zes'} completed`,
      icon: ListChecks,
      color: 'text-[#6D28D9]',
      bg: 'bg-[#F5F3FF]',
      tab: 'quizzes' as WorkspaceTab,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#6D28D9] mb-1">
            {isDemo ? 'Sample Demo Workspace' : 'Student Dashboard'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] tracking-tight">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track your uploaded materials, active recall progress, quizzes, and upcoming study tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('materials')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Upload Material
        </button>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="text-left bg-white rounded-xl border border-slate-200 hover:border-[#6D28D9]/40 p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-slate-600">{item.label}</span>
                <span className={`w-9 h-9 rounded-lg ${item.bg} ${item.color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="font-display text-3xl font-bold text-[#0F1E3D] tabular-nums">
                {item.value}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 group-hover:text-[#6D28D9] transition-colors">
                {item.detail}
              </p>
            </button>
          );
        })}
      </div>

      {/* Study Progress Bar Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
              <CalendarCheck2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#0F1E3D]">Overall Study Progress</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {stats.completedTasks} of {stats.totalTasks} scheduled study tasks completed
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-display text-2xl font-bold text-[#0F1E3D] tabular-nums">
              {stats.studyProgressPct}%
            </span>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-sm font-semibold text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Open Planner
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0284C7] via-[#6D28D9] to-[#7C3AED] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, stats.studyProgressPct))}%` }}
          />
        </div>
      </div>

      {/* Two-Column Split: Upcoming Tasks & Recent Materials */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Study Tasks */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0F1E3D]">Upcoming Study Tasks</h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
            >
              View full timetable
            </button>
          </div>

          {upcomingTasks.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center">
              <CalendarCheck2 className="w-8 h-8 text-slate-300 mb-3" />
              <p className="text-sm font-medium text-[#0F1E3D]">No upcoming study tasks</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Generate a personalised study timetable with your exam dates to see daily tasks here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="mt-4 px-4 py-2 text-xs font-semibold text-[#6D28D9] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-lg cursor-pointer"
              >
                Create Study Plan
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcomingTasks.map((task) => (
                <li key={task.id} className="px-6 py-3.5 flex items-start gap-3 hover:bg-slate-50/70 transition-colors">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id, !task.completed)}
                    aria-label={`Mark "${task.title}" as completed`}
                    className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      task.completed
                        ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                        : 'border-slate-300 hover:border-[#6D28D9] bg-white'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        task.completed ? 'line-through text-slate-400' : 'text-[#0F1E3D]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {task.subject} <span aria-hidden="true">·</span> {formatDateShort(task.studyDate)}{' '}
                      <span aria-hidden="true">·</span>{' '}
                      <span className="tabular-nums">{task.durationMinutes} min</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recently Uploaded Documents */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0F1E3D]">Recently Uploaded Documents</h2>
            <button
              type="button"
              onClick={() => onNavigate('materials')}
              className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>

          {recentMaterials.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center">
              <FileText className="w-8 h-8 text-slate-300 mb-3" />
              <p className="text-sm font-medium text-[#0F1E3D]">No documents uploaded yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Upload a PDF, DOCX, or TXT file to start generating AI summaries, flashcards, and quizzes.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('materials')}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] hover:bg-[#172B54] rounded-lg cursor-pointer"
              >
                Upload First Document
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentMaterials.map((material) => (
                <li key={material.id} className="px-6 py-3.5 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F1E3D] truncate">{material.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {material.subject} <span aria-hidden="true">·</span>{' '}
                        {material.fileType.toUpperCase()} <span aria-hidden="true">·</span>{' '}
                        <span className="tabular-nums">{formatBytes(material.fileSize)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onQuickGenerate('summaries', material)}
                        className="px-2 py-1 text-xs font-medium text-[#6D28D9] hover:bg-[#EDE9FE] rounded-md cursor-pointer"
                      >
                        Summary
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickGenerate('flashcards', material)}
                        className="px-2 py-1 text-xs font-medium text-[#0284C7] hover:bg-[#E0F2FE] rounded-md cursor-pointer"
                      >
                        Cards
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickGenerate('quizzes', material)}
                        className="px-2 py-1 text-xs font-medium text-[#0F1E3D] hover:bg-slate-200/70 rounded-md cursor-pointer"
                      >
                        Quiz
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Quiz Performance Strip */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0F1E3D]">Recent Quiz Performance</h2>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
          >
            View performance analytics
          </button>
        </div>

        {recentQuizzes.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No completed quizzes yet. Generate a quiz from any uploaded material to track your scores here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="px-6 py-3">Quiz</th>
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-6 py-3 text-right">Score</th>
                  <th className="px-6 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentQuizzes.map((quiz) => (
                  <tr key={quiz.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-medium text-[#0F1E3D]">{quiz.title}</td>
                    <td className="px-6 py-3 text-slate-600">{quiz.subject}</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums font-semibold">
                      <span
                        className={
                          (quiz.percentage ?? 0) >= 80
                            ? 'text-emerald-700'
                            : (quiz.percentage ?? 0) >= 60
                              ? 'text-[#0284C7]'
                              : 'text-amber-700'
                        }
                      >
                        {quiz.score}/{quiz.totalQuestions} ({quiz.percentage}%)
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right text-slate-500 tabular-nums">
                      {quiz.completedAt ? formatDateShort(quiz.completedAt) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
