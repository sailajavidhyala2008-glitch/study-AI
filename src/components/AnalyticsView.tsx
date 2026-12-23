import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Lightbulb,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsData, AnalyticsInsight } from '../types.ts';
import { apiRequest } from '../lib/api.ts';
import { DEMO_INSIGHT } from '../data/demoData.ts';

interface AnalyticsViewProps {
  analytics: AnalyticsData;
  isDemo: boolean;
}

export function AnalyticsView({ analytics, isDemo }: AnalyticsViewProps) {
  const [insight, setInsight] = useState<AnalyticsInsight | null>(
    isDemo ? DEMO_INSIGHT : null,
  );
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateInsights = async () => {
    setError(null);
    if (isDemo) {
      setInsight(DEMO_INSIGHT);
      return;
    }
    setLoadingInsight(true);
    try {
      const res = await apiRequest<{ insights: AnalyticsInsight }>(
        '/api/ai/analytics-insights',
        { method: 'POST' },
      );
      setInsight(res.insights);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate improvement suggestions.');
    } finally {
      setLoadingInsight(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] tracking-tight">
            Performance Analytics
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review quiz score trends, compare strong and weak subjects, and identify topics that need extra revision.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateInsights}
          disabled={loadingInsight}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loadingInsight ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Lightbulb className="w-4 h-4" />
          )}
          {loadingInsight ? 'Analyzing...' : isDemo ? 'Show Sample Insights' : 'Get AI Suggestions'}
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Completed Study Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0F1E3D] tabular-nums">
            {analytics.taskStats.completed} / {analytics.taskStats.total}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {analytics.taskStats.completionPct}% complete · {analytics.taskStats.minutesCompleted} min studied
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Strong Subjects (75%+)</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-lg font-bold text-[#0F1E3D] truncate">
            {analytics.strongSubjects.length > 0
              ? analytics.strongSubjects.join(', ')
              : 'Not enough data yet'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Based on completed practice quizzes
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Needs More Practice (&lt;65%)</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-display text-lg font-bold text-[#0F1E3D] truncate">
            {analytics.weakSubjects.length > 0
              ? analytics.weakSubjects.join(', ')
              : 'None flagged'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Prioritize these before upcoming exams
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-display text-base font-bold text-[#0F1E3D] mb-1">
            Quiz Score Progression
          </h2>
          <p className="text-xs text-slate-500 mb-5">Percentage score across completed quizzes</p>
          {analytics.quizHistory.length === 0 ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center text-slate-400">
              <BarChart3 className="w-8 h-8 mb-2" />
              <p className="text-sm text-slate-500">Complete a quiz to see your score chart here.</p>
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.quizHistory} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} unit="%" />
                  <Tooltip
                    formatter={(value: unknown) => [`${String(value)}%`, 'Score']}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    stroke="#6D28D9"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#6D28D9', stroke: '#FFFFFF', strokeWidth: 2 }}
                    activeDot={{ r: 7, fill: '#0284C7' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-display text-base font-bold text-[#0F1E3D] mb-1">
            Average Score by Subject
          </h2>
          <p className="text-xs text-slate-500 mb-5">Compare mastery across your enrolled courses</p>
          {analytics.subjectStats.filter((s) => s.quizCount > 0).length === 0 ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center text-slate-400">
              <BarChart3 className="w-8 h-8 mb-2" />
              <p className="text-sm text-slate-500">Quiz results by subject will appear here.</p>
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.subjectStats.filter((s) => s.quizCount > 0)}
                  margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} unit="%" />
                  <Tooltip
                    formatter={(value: unknown) => [`${String(value)}%`, 'Average']}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="averageScore" fill="#0F1E3D" radius={[6, 6, 0, 0]} maxBarSize={56} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Topics Needing Revision & Subject Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-[#0F1E3D]">
              Topics Needing More Revision
            </h2>
          </div>
          {analytics.topicsNeedingRevision.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No weak topics flagged yet. Missed quiz answers and flashcards marked Need Revision will appear here automatically.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {analytics.topicsNeedingRevision.map((item, idx) => (
                <li key={idx} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F1E3D] truncate">{item.topic}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.subject} <span aria-hidden="true">·</span> {item.reason}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-700 tabular-nums shrink-0">
                    {item.count}x flagged
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-[#0F1E3D]">Subject Mastery Summary</h2>
          </div>
          {analytics.subjectStats.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              Start studying materials to populate your subject mastery breakdown.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="px-6 py-3">Subject</th>
                    <th className="px-4 py-3 text-right">Quiz Avg</th>
                    <th className="px-4 py-3 text-right">Cards Known</th>
                    <th className="px-6 py-3 text-right">Tasks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.subjectStats.map((s) => (
                    <tr key={s.subject}>
                      <td className="px-6 py-3 font-medium text-[#0F1E3D]">{s.subject}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {s.quizCount > 0 ? `${s.averageScore}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                        {s.flashcardsKnown}
                      </td>
                      <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-600">
                        {s.tasksCompleted}/{s.tasksTotal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Personalized Improvement Suggestions */}
      {insight && (
        <section className="rounded-2xl bg-[#0F1E3D] text-white p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
              <Lightbulb className="w-5 h-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#38BDF8] mb-1">
                {isDemo ? 'Sample Improvement Suggestions (Demo Mode)' : 'AI Improvement Suggestions'}
              </p>
              <h2 className="font-display text-xl font-bold">{insight.headline}</h2>
              <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">{insight.summary}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {insight.suggestions.map((s, idx) => (
              <div key={idx} className="rounded-xl bg-white/8 border border-white/15 p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#A78BFA]">
                    {s.priority === 'high'
                      ? 'High Priority'
                      : s.priority === 'medium'
                        ? 'Medium Priority'
                        : 'Maintenance'}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300" />
                </div>
                <p className="text-sm font-bold text-white">{s.title}</p>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{s.action}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
