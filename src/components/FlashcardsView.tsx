import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  RotateCw,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import type { Flashcard, StudyMaterial } from '../types.ts';
import { apiRequest } from '../lib/api.ts';

interface FlashcardsViewProps {
  materials: StudyMaterial[];
  flashcards: Flashcard[];
  initialMaterialId: number | null;
  isDemo: boolean;
  onFlashcardsAdded: (cards: Flashcard[]) => void;
  onFlashcardUpdated: (card: Flashcard) => void;
  onFlashcardDeleted: (id: number) => void;
}

export function FlashcardsView({
  materials,
  flashcards,
  initialMaterialId,
  isDemo,
  onFlashcardsAdded,
  onFlashcardUpdated,
  onFlashcardDeleted,
}: FlashcardsViewProps) {
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    initialMaterialId ? String(initialMaterialId) : materials[0] ? String(materials[0].id) : '',
  );
  const [count, setCount] = useState<number>(8);
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'review' | 'known'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [viewMode, setViewMode] = useState<'deck' | 'grid'>('deck');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialMaterialId) {
      setSelectedMaterialId(String(initialMaterialId));
    } else if (!selectedMaterialId && materials[0]) {
      setSelectedMaterialId(String(materials[0].id));
    }
  }, [initialMaterialId, materials, selectedMaterialId]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    flashcards.forEach((f) => set.add(f.subject));
    return Array.from(set).sort();
  }, [flashcards]);

  const filteredCards = useMemo(() => {
    return flashcards.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (subjectFilter !== 'all' && f.subject !== subjectFilter) return false;
      return true;
    });
  }, [flashcards, statusFilter, subjectFilter]);

  useEffect(() => {
    if (currentIndex >= filteredCards.length) {
      setCurrentIndex(Math.max(0, filteredCards.length - 1));
      setFlipped(false);
    }
  }, [filteredCards.length, currentIndex]);

  const currentCard = filteredCards[currentIndex] ?? null;

  const knownCount = flashcards.filter((f) => f.status === 'known').length;
  const reviewCount = flashcards.filter((f) => f.status === 'review').length;

  const handleGenerate = async () => {
    setError(null);
    if (isDemo) {
      setError('Live AI flashcard generation requires signing in with your Google account. You can still flip and mark the sample cards below.');
      return;
    }
    const materialId = Number(selectedMaterialId);
    if (!materialId) {
      setError('Please select a study document first.');
      return;
    }
    setGenerating(true);
    try {
      const res = await apiRequest<{ flashcards: Flashcard[] }>('/api/ai/flashcards', {
        method: 'POST',
        body: JSON.stringify({ materialId, count }),
      });
      onFlashcardsAdded(res.flashcards);
      setStatusFilter('all');
      setSubjectFilter('all');
      setCurrentIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate flashcards.');
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkStatus = async (card: Flashcard, nextStatus: 'known' | 'review') => {
    setError(null);
    if (isDemo) {
      onFlashcardUpdated({
        ...card,
        status: nextStatus,
        lastReviewedAt: new Date().toISOString(),
      });
      if (viewMode === 'deck' && currentIndex < filteredCards.length - 1) {
        setFlipped(false);
        setCurrentIndex((i) => i + 1);
      }
      return;
    }
    try {
      const res = await apiRequest<{ flashcard: Flashcard }>(`/api/flashcards/${card.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      onFlashcardUpdated({ ...card, ...res.flashcard });
      if (viewMode === 'deck' && currentIndex < filteredCards.length - 1) {
        setFlipped(false);
        setCurrentIndex((i) => i + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update card status.');
    }
  };

  const handleDelete = async (id: number) => {
    if (isDemo) {
      setError('Sample cards cannot be deleted in Demo Mode.');
      return;
    }
    try {
      await apiRequest(`/api/flashcards/${id}`, { method: 'DELETE' });
      onFlashcardDeleted(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete flashcard.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] tracking-tight">
          AI Flashcard Generator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Build active-recall decks from your notes. Flip cards to test your memory and mark each card as Known or Need Revision.
        </p>
      </div>

      {/* Generator Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6">
            <label htmlFor="flashcard-material" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Source Study Material
            </label>
            <select
              id="flashcard-material"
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
            <label htmlFor="flashcard-count" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Number of Cards
            </label>
            <select
              id="flashcard-count"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
            >
              <option value={6}>6 cards</option>
              <option value={8}>8 cards</option>
              <option value={10}>10 cards</option>
              <option value={12}>12 cards</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating || materials.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
              {generating ? 'Creating...' : 'Create Flashcards'}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Filters & Stats Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
            {(['all', 'new', 'review', 'known'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setCurrentIndex(0);
                  setFlipped(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-[#0F1E3D] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F1E3D]'
                }`}
              >
                {status === 'all'
                  ? `All (${flashcards.length})`
                  : status === 'known'
                    ? `Known (${knownCount})`
                    : status === 'review'
                      ? `Revision (${reviewCount})`
                      : 'New'}
              </button>
            ))}
          </div>

          {subjects.length > 1 && (
            <select
              aria-label="Filter flashcards by subject"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setCurrentIndex(0);
                setFlipped(false);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-[#0F1E3D]"
            >
              <option value="all">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          )}
        </div>

        <div className="inline-flex p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setViewMode('deck')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewMode === 'deck' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
            }`}
          >
            Interactive Deck
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewMode === 'grid' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
            }`}
          >
            All Cards Grid
          </button>
        </div>
      </div>

      {/* Content */}
      {filteredCards.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Layers className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#0F1E3D]">No flashcards match this view</p>
          <p className="text-xs text-slate-500 mt-1">
            Generate new cards from a document above or switch filters to see existing flashcards.
          </p>
        </div>
      ) : viewMode === 'deck' && currentCard ? (
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Progress header */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-[#0F1E3D] tabular-nums">
              Card {currentIndex + 1} of {filteredCards.length}
            </span>
            <span>
              {currentCard.subject} <span aria-hidden="true">·</span> {currentCard.topic}
            </span>
          </div>

          {/* 3D Flip Card */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Flip flashcard to reveal answer"
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            className="perspective-1200 h-[310px] sm:h-[340px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded-2xl"
          >
            <div
              className={`relative w-full h-full transition-transform duration-500 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front (Question) */}
              <div className="absolute inset-0 backface-hidden bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-[#6D28D9]">Question</span>
                  <span>
                    Status:{' '}
                    <strong className="text-[#0F1E3D]">
                      {currentCard.status === 'known'
                        ? 'Known'
                        : currentCard.status === 'review'
                          ? 'Need Revision'
                          : 'New'}
                    </strong>
                  </span>
                </div>

                <p className="font-display text-xl sm:text-2xl font-bold text-[#0F1E3D] text-center leading-snug">
                  {currentCard.question}
                </p>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Click card to reveal answer</span>
                </div>
              </div>

              {/* Back (Answer) */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#0F1E3D] text-white rounded-2xl p-8 sm:p-10 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold text-[#38BDF8]">Answer</span>
                  <span>{currentCard.topic}</span>
                </div>

                <p className="text-base sm:text-lg text-white text-center leading-relaxed font-medium">
                  {currentCard.answer}
                </p>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Click to flip back to question</span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => {
                  setFlipped(false);
                  setCurrentIndex((i) => Math.max(0, i - 1));
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={currentIndex >= filteredCards.length - 1}
                onClick={() => {
                  setFlipped(false);
                  setCurrentIndex((i) => Math.min(filteredCards.length - 1, i + 1));
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleMarkStatus(currentCard, 'review')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer"
              >
                <AlertCircle className="w-4 h-4" />
                Need Revision
              </button>
              <button
                type="button"
                onClick={() => handleMarkStatus(currentCard, 'known')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Mark Known
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCards.map((card) => (
            <div key={card.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                  <span className="truncate">{card.subject} · {card.topic}</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(card.id)}
                    className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer shrink-0"
                    aria-label="Delete flashcard"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm font-bold text-[#0F1E3D] leading-snug">{card.question}</p>
                <p className="text-xs text-slate-600 mt-2.5 pt-2.5 border-t border-slate-100 leading-relaxed">
                  {card.answer}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span
                  className={`text-xs font-semibold ${
                    card.status === 'known'
                      ? 'text-emerald-700'
                      : card.status === 'review'
                        ? 'text-amber-700'
                        : 'text-slate-500'
                  }`}
                >
                  {card.status === 'known' ? 'Known' : card.status === 'review' ? 'Need Revision' : 'New'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMarkStatus(card, 'review')}
                    className="px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 rounded cursor-pointer"
                  >
                    Revision
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkStatus(card, 'known')}
                    className="px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                  >
                    Known
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
