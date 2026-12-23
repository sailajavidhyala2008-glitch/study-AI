import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth, logOut } from './lib/firebase.ts';
import { apiRequest } from './lib/api.ts';
import type {
  AnalyticsData,
  DashboardData,
  Flashcard,
  QuizAttempt,
  StudyMaterial,
  StudyPlan,
  StudySummary,
} from './types.ts';
import {
  DEMO_FLASHCARDS,
  DEMO_MATERIALS,
  DEMO_PLANS,
  DEMO_QUIZZES,
  DEMO_SUMMARIES,
  buildDemoAnalytics,
  buildDemoDashboard,
} from './data/demoData.ts';
import { LandingPage } from './components/LandingPage.tsx';
import { AuthPage } from './components/AuthPage.tsx';
import { WorkspaceShell } from './components/WorkspaceShell.tsx';
import { OverviewView, type WorkspaceTab } from './components/OverviewView.tsx';
import { MaterialsView } from './components/MaterialsView.tsx';
import { SummariesView } from './components/SummariesView.tsx';
import { FlashcardsView } from './components/FlashcardsView.tsx';
import { QuizzesView } from './components/QuizzesView.tsx';
import { PlannerView } from './components/PlannerView.tsx';
import { AnalyticsView } from './components/AnalyticsView.tsx';

type AppRoute = 'landing' | 'auth' | 'app';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [preselectedMaterialId, setPreselectedMaterialId] = useState<number | null>(null);

  // Workspace Data State
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [summaries, setSummaries] = useState<StudySummary[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>([]);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setIsDemo(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [
        dashRes,
        matRes,
        sumRes,
        fcRes,
        quizRes,
        planRes,
        analyticsRes,
      ] = await Promise.all([
        apiRequest<DashboardData>('/api/dashboard'),
        apiRequest<{ materials: StudyMaterial[] }>('/api/materials'),
        apiRequest<{ summaries: StudySummary[] }>('/api/summaries'),
        apiRequest<{ flashcards: Flashcard[] }>('/api/flashcards'),
        apiRequest<{ quizzes: QuizAttempt[] }>('/api/quizzes'),
        apiRequest<{ plans: StudyPlan[] }>('/api/plans'),
        apiRequest<AnalyticsData>('/api/analytics'),
      ]);
      setDashboard(dashRes);
      setMaterials(matRes.materials);
      setSummaries(sumRes.summaries);
      setFlashcards(fcRes.flashcards);
      setQuizzes(quizRes.quizzes);
      setPlans(planRes.plans);
      setAnalytics(analyticsRes);
    } catch (err) {
      console.error('Failed to load workspace data:', err);
      setDataError(
        err instanceof Error
          ? err.message
          : 'Unable to load your study data right now. Please refresh or try again.',
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (route === 'app' && user && !isDemo) {
      void loadWorkspaceData();
    }
  }, [route, user, isDemo, loadWorkspaceData]);

  const enterDemoMode = () => {
    setIsDemo(true);
    setDataError(null);
    setMaterials(DEMO_MATERIALS);
    setSummaries(DEMO_SUMMARIES);
    setFlashcards(DEMO_FLASHCARDS);
    setQuizzes(DEMO_QUIZZES);
    setPlans(DEMO_PLANS);
    setDashboard(buildDemoDashboard());
    setAnalytics(buildDemoAnalytics());
    setActiveTab('overview');
    setRoute('app');
  };

  const refreshDerivedStats = useCallback(async () => {
    if (isDemo || !user) return;
    try {
      const [dashRes, analyticsRes] = await Promise.all([
        apiRequest<DashboardData>('/api/dashboard'),
        apiRequest<AnalyticsData>('/api/analytics'),
      ]);
      setDashboard(dashRes);
      setAnalytics(analyticsRes);
    } catch (err) {
      console.error('Failed to refresh dashboard/analytics stats:', err);
    }
  }, [isDemo, user]);

  const handleToggleTask = async (taskId: number, completed: boolean) => {
    // Update optimistically for snappy UX
    setPlans((prev) =>
      prev.map((plan) => ({
        ...plan,
        tasks: plan.tasks.map((task) =>
          task.id === taskId
            ? { ...task, completed, completedAt: completed ? new Date().toISOString() : null }
            : task,
        ),
      })),
    );
    setDashboard((prev) => {
      if (!prev) return prev;
      const delta = completed ? 1 : -1;
      const nextCompleted = Math.max(0, Math.min(prev.stats.totalTasks, prev.stats.completedTasks + delta));
      const pct = prev.stats.totalTasks > 0 ? Math.round((nextCompleted / prev.stats.totalTasks) * 100) : 0;
      return {
        ...prev,
        stats: {
          ...prev.stats,
          completedTasks: nextCompleted,
          studyProgressPct: pct,
        },
        upcomingTasks: prev.upcomingTasks.map((t) =>
          t.id === taskId ? { ...t, completed } : t,
        ),
      };
    });

    if (isDemo) {
      return;
    }

    try {
      await apiRequest(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      });
      await refreshDerivedStats();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to update task status.');
      await loadWorkspaceData();
    }
  };

  const handleQuickGenerate = (
    tab: 'summaries' | 'flashcards' | 'quizzes',
    material: StudyMaterial,
  ) => {
    setPreselectedMaterialId(material.id);
    setActiveTab(tab);
  };

  const handleSignOut = async () => {
    if (isDemo) {
      setIsDemo(false);
      setRoute('landing');
      return;
    }
    try {
      await logOut();
    } catch (err) {
      console.error('Sign out error:', err);
    }
    setUser(null);
    setMaterials([]);
    setSummaries([]);
    setFlashcards([]);
    setQuizzes([]);
    setPlans([]);
    setDashboard(null);
    setAnalytics(null);
    setRoute('landing');
  };

  const emptyDashboard: DashboardData = useMemo(
    () => ({
      stats: {
        totalMaterials: 0,
        totalSummaries: 0,
        totalFlashcards: 0,
        flashcardsMastered: 0,
        flashcardsReview: 0,
        quizzesCompleted: 0,
        averageQuizScore: null,
        totalTasks: 0,
        completedTasks: 0,
        studyProgressPct: 0,
      },
      upcomingTasks: [],
      recentMaterials: [],
      recentQuizzes: [],
    }),
    [],
  );

  const emptyAnalytics: AnalyticsData = useMemo(
    () => ({
      quizHistory: [],
      subjectStats: [],
      taskStats: {
        total: 0,
        completed: 0,
        pending: 0,
        completionPct: 0,
        minutesCompleted: 0,
        minutesPlanned: 0,
      },
      topicsNeedingRevision: [],
      strongSubjects: [],
      weakSubjects: [],
    }),
    [],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-6 h-6 animate-spin text-[#6D28D9]" />
          <span className="text-sm font-medium">Loading StudyAI...</span>
        </div>
      </div>
    );
  }

  if (route === 'landing') {
    return (
      <LandingPage
        isAuthenticated={Boolean(user)}
        onOpenDashboard={() => {
          setIsDemo(false);
          setRoute('app');
        }}
        onGetStarted={() => {
          setAuthMode('signup');
          setRoute('auth');
        }}
        onLogin={() => {
          setAuthMode('login');
          setRoute('auth');
        }}
        onTryDemo={enterDemoMode}
      />
    );
  }

  if (route === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        onBack={() => setRoute('landing')}
        onSuccess={() => {
          setIsDemo(false);
          setActiveTab('overview');
          setRoute('app');
        }}
        onEnterDemo={enterDemoMode}
      />
    );
  }

  const displayName = isDemo
    ? 'Sample Student'
    : user?.displayName || user?.email?.split('@')[0] || 'Student';
  const displayEmail = isDemo ? 'demo-preview@studyai.local' : user?.email || '';

  return (
    <WorkspaceShell
      activeTab={activeTab}
      onSelectTab={(tab) => setActiveTab(tab)}
      userName={displayName}
      userEmail={displayEmail}
      userPhoto={isDemo ? null : user?.photoURL}
      isDemo={isDemo}
      onSignOut={handleSignOut}
      onGoHome={() => setRoute('landing')}
      onSwitchToRealLogin={() => {
        setAuthMode('signup');
        setRoute('auth');
      }}
    >
      {dataError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-4"
        >
          <span>{dataError}</span>
          {!isDemo && (
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer shrink-0"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loadingData && !dashboard ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-[#6D28D9]" />
          <p className="text-sm font-medium">Loading your study workspace...</p>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <OverviewView
              data={dashboard ?? emptyDashboard}
              userName={displayName.split(' ')[0]}
              isDemo={isDemo}
              onNavigate={setActiveTab}
              onToggleTask={handleToggleTask}
              onQuickGenerate={handleQuickGenerate}
            />
          )}

          {activeTab === 'materials' && (
            <MaterialsView
              materials={materials}
              isDemo={isDemo}
              onMaterialAdded={(mat) => {
                setMaterials((prev) => [mat, ...prev]);
                void refreshDerivedStats();
              }}
              onMaterialDeleted={(id) => {
                setMaterials((prev) => prev.filter((m) => m.id !== id));
                setSummaries((prev) => prev.filter((s) => s.materialId !== id));
                setFlashcards((prev) => prev.filter((f) => f.materialId !== id));
                setQuizzes((prev) => prev.filter((q) => q.materialId !== id));
                void refreshDerivedStats();
              }}
              onQuickGenerate={handleQuickGenerate}
            />
          )}

          {activeTab === 'summaries' && (
            <SummariesView
              materials={materials}
              summaries={summaries}
              initialMaterialId={preselectedMaterialId}
              isDemo={isDemo}
              onSummaryAdded={(summary) => {
                setSummaries((prev) => [summary, ...prev]);
                void refreshDerivedStats();
              }}
              onSummaryDeleted={(id) => {
                setSummaries((prev) => prev.filter((s) => s.id !== id));
                void refreshDerivedStats();
              }}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardsView
              materials={materials}
              flashcards={flashcards}
              initialMaterialId={preselectedMaterialId}
              isDemo={isDemo}
              onFlashcardsAdded={(cards) => {
                setFlashcards((prev) => [...cards, ...prev]);
                void refreshDerivedStats();
              }}
              onFlashcardUpdated={(updated) => {
                setFlashcards((prev) =>
                  prev.map((c) => (c.id === updated.id ? updated : c)),
                );
                void refreshDerivedStats();
              }}
              onFlashcardDeleted={(id) => {
                setFlashcards((prev) => prev.filter((c) => c.id !== id));
                void refreshDerivedStats();
              }}
            />
          )}

          {activeTab === 'quizzes' && (
            <QuizzesView
              materials={materials}
              quizzes={quizzes}
              initialMaterialId={preselectedMaterialId}
              isDemo={isDemo}
              onQuizAdded={(quiz) => {
                setQuizzes((prev) => [quiz, ...prev]);
                void refreshDerivedStats();
              }}
              onQuizUpdated={(updated) => {
                setQuizzes((prev) =>
                  prev.map((q) => (q.id === updated.id ? updated : q)),
                );
                void refreshDerivedStats();
              }}
              onQuizDeleted={(id) => {
                setQuizzes((prev) => prev.filter((q) => q.id !== id));
                void refreshDerivedStats();
              }}
            />
          )}

          {activeTab === 'planner' && (
            <PlannerView
              plans={plans}
              isDemo={isDemo}
              onPlanAdded={(plan) => {
                setPlans((prev) => [plan, ...prev]);
                void refreshDerivedStats();
              }}
              onPlanDeleted={(id) => {
                setPlans((prev) => prev.filter((p) => p.id !== id));
                void refreshDerivedStats();
              }}
              onToggleTask={handleToggleTask}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView analytics={analytics ?? emptyAnalytics} isDemo={isDemo} />
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
