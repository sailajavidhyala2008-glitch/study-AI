import { useEffect, useState } from 'react';
import { BookOpen, Check, Copy, Lightbulb, Loader2, Trash2 } from 'lucide-react';
import type { StudyMaterial, StudySummary } from '../types.ts';
import { apiRequest, formatDateShort } from '../lib/api.ts';

interface SummariesViewProps {
  materials: StudyMaterial[];
  summaries: StudySummary[];
  initialMaterialId: number | null;
  isDemo: boolean;
  onSummaryAdded: (summary: StudySummary) => void;
  onSummaryDeleted: (id: number) => void;
}

export function SummariesView({
  materials,
  summaries,
  initialMaterialId,
  isDemo,
  onSummaryAdded,
  onSummaryDeleted,
}: SummariesViewProps) {
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    initialMaterialId ? String(initialMaterialId) : materials[0] ? String(materials[0].id) : '',
  );
  const [mode, setMode] = useState<'short' | 'detailed'>('detailed');
  const [activeSummaryId, setActiveSummaryId] = useState<number | null>(
    summaries[0]?.id ?? null,
  );
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialMaterialId) {
      setSelectedMaterialId(String(initialMaterialId));
    } else if (!selectedMaterialId && materials[0]) {
      setSelectedMaterialId(String(materials[0].id));
    }
  }, [initialMaterialId, materials, selectedMaterialId]);

  useEffect(() => {
    if (activeSummaryId === null && summaries[0]) {
      setActiveSummaryId(summaries[0].id);
    }
  }, [summaries, activeSummaryId]);

  const activeSummary =
    summaries.find((s) => s.id === activeSummaryId) ?? summaries[0] ?? null;

  const handleGenerate = async () => {
    setError(null);
    if (isDemo) {
      setError('Live AI summary generation requires signing in with your Google account. The summaries shown below are clearly labelled Sample Demo Data.');
      return;
    }
    const materialId = Number(selectedMaterialId);
    if (!materialId) {
      setError('Please select a study document first.');
      return;
    }
    setGenerating(true);
    try {
      const res = await apiRequest<{ summary: StudySummary }>('/api/ai/summary', {
        method: 'POST',
        body: JSON.stringify({ materialId, mode }),
      });
      onSummaryAdded(res.summary);
      setActiveSummaryId(res.summary.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate summary.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!activeSummary) return;
    const text = [
      activeSummary.title,
      '',
      activeSummary.overview,
      '',
      ...activeSummary.sections.flatMap((sec) => [
        sec.heading,
        ...sec.bullets.map((b) => `- ${b}`),
        `Simple explanation: ${sec.simpleExplanation}`,
        '',
      ]),
      'Key Concepts:',
      ...activeSummary.keyConcepts.map((c) => `${c.term}: ${c.definition}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Unable to copy summary to clipboard.');
    }
  };

  const handleDelete = async (id: number) => {
    if (isDemo) {
      setError('Sample summaries cannot be deleted in Demo Mode.');
      return;
    }
    try {
      await apiRequest(`/api/summaries/${id}`, { method: 'DELETE' });
      onSummaryDeleted(id);
      if (activeSummaryId === id) {
        const next = summaries.find((s) => s.id !== id);
        setActiveSummaryId(next?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete summary.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] tracking-tight">
          AI Summary Generator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate short quick-review outlines or detailed structured study guides with highlighted concepts and plain-English explanations.
        </p>
      </div>

      {/* Generator Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5">
            <label htmlFor="summary-material" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Source Study Material
            </label>
            <select
              id="summary-material"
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

          <div className="lg:col-span-4">
            <span className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">Summary Depth</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('short')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'short'
                    ? 'bg-white text-[#0F1E3D] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F1E3D]'
                }`}
              >
                Short Summary
              </button>
              <button
                type="button"
                onClick={() => setMode('detailed')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'detailed'
                    ? 'bg-white text-[#0F1E3D] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F1E3D]'
                }`}
              >
                Detailed Guide
              </button>
            </div>
          </div>

          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating || materials.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
              {generating ? 'Generating...' : 'Generate Summary'}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Main Content Split */}
      {summaries.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#0F1E3D]">No summaries generated yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Select one of your uploaded study documents above and choose Short or Detailed mode to generate your first study guide.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Saved Summaries Sidebar */}
          <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-semibold text-slate-500">
              Saved Summaries ({summaries.length})
            </div>
            <ul className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {summaries.map((s) => {
                const isActive = activeSummary?.id === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setActiveSummaryId(s.id)}
                      className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#F5F3FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <p className={`text-sm font-semibold truncate ${isActive ? 'text-[#5B21B6]' : 'text-[#0F1E3D]'}`}>
                        {s.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {s.mode === 'detailed' ? 'Detailed' : 'Short'}{' '}
                        <span aria-hidden="true">·</span> {s.subject || 'General'}{' '}
                        <span aria-hidden="true">·</span> {formatDateShort(s.createdAt)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Summary Reader */}
          {activeSummary && (
            <article className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-7">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-1.5">
                    {activeSummary.mode === 'detailed' ? 'Detailed Study Guide' : 'Short Quick Review'}{' '}
                    <span aria-hidden="true">·</span> {activeSummary.materialTitle || activeSummary.subject}{' '}
                    <span aria-hidden="true">·</span> {formatDateShort(activeSummary.createdAt)}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0F1E3D]">
                    {activeSummary.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(activeSummary.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    aria-label="Delete summary"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD]/60">
                <p className="text-sm text-[#0F1E3D] leading-relaxed">{activeSummary.overview}</p>
              </div>

              <div className="space-y-6">
                {activeSummary.sections.map((section, idx) => (
                  <section key={`${section.heading}-${idx}`} className="space-y-3">
                    <h3 className="font-display text-lg font-bold text-[#0F1E3D]">
                      {section.heading}
                    </h3>
                    <ul className="space-y-2 pl-5 list-disc text-sm text-slate-700 leading-relaxed marker:text-[#6D28D9]">
                      {section.bullets.map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F5F3FF] text-sm text-[#3B0764]">
                      <Lightbulb className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Easy explanation: </span>
                        <span>{section.simpleExplanation}</span>
                      </div>
                    </div>
                  </section>
                ))}
              </div>

              {activeSummary.keyConcepts.length > 0 && (
                <section className="pt-5 border-t border-slate-200">
                  <h3 className="font-display text-base font-bold text-[#0F1E3D] mb-4">
                    Key Concepts to Remember
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeSummary.keyConcepts.map((concept, idx) => (
                      <div key={idx} className="p-3.5 rounded-lg border border-slate-200 bg-[#F7F9FC]">
                        <p className="text-sm font-bold text-[#0F1E3D]">{concept.term}</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{concept.definition}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </article>
          )}
        </div>
      )}
    </div>
  );
}
