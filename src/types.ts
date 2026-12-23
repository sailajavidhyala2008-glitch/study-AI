export interface SummarySection {
  heading: string;
  bullets: string[];
  simpleExplanation: string;
}

export interface KeyConcept {
  term: string;
  definition: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface PlanSubjectInput {
  subject: string;
  topics: string[];
  examDate: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface StudyMaterial {
  id: number;
  title: string;
  subject: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  extractedText: string;
  wordCount: number;
  createdAt: string;
}

export interface StudySummary {
  id: number;
  materialId: number;
  materialTitle?: string;
  subject?: string;
  mode: 'short' | 'detailed';
  title: string;
  overview: string;
  sections: SummarySection[];
  keyConcepts: KeyConcept[];
  createdAt: string;
}

export interface Flashcard {
  id: number;
  materialId: number;
  materialTitle?: string;
  subject: string;
  question: string;
  answer: string;
  topic: string;
  status: 'new' | 'known' | 'review';
  lastReviewedAt: string | null;
  createdAt: string;
}

export interface QuizAttempt {
  id: number;
  materialId: number;
  materialTitle?: string;
  subject: string;
  title: string;
  questions: QuizQuestion[];
  answers: number[] | null;
  score: number | null;
  totalQuestions: number;
  percentage: number | null;
  completedAt: string | null;
  createdAt: string;
}

export interface StudyTask {
  id: number;
  planId: number;
  subject: string;
  topic: string;
  title: string;
  description: string;
  studyDate: string;
  durationMinutes: number;
  sessionType: 'study' | 'practice' | 'review' | 'quiz';
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface StudyPlan {
  id: number;
  title: string;
  subjects: PlanSubjectInput[];
  dailyHours: number;
  overview: string;
  createdAt: string;
  tasks: StudyTask[];
}

export interface DashboardData {
  stats: {
    totalMaterials: number;
    totalSummaries: number;
    totalFlashcards: number;
    flashcardsMastered: number;
    flashcardsReview: number;
    quizzesCompleted: number;
    averageQuizScore: number | null;
    totalTasks: number;
    completedTasks: number;
    studyProgressPct: number;
  };
  upcomingTasks: StudyTask[];
  recentMaterials: StudyMaterial[];
  recentQuizzes: Array<{
    id: number;
    title: string;
    subject: string;
    score: number | null;
    totalQuestions: number;
    percentage: number | null;
    completedAt: string | null;
  }>;
}

export interface SubjectStat {
  subject: string;
  averageScore: number;
  quizCount: number;
  flashcardsKnown: number;
  flashcardsReview: number;
  tasksCompleted: number;
  tasksTotal: number;
  status: 'strong' | 'developing' | 'needs_focus';
}

export interface AnalyticsData {
  quizHistory: Array<{
    id: number;
    title: string;
    subject: string;
    date: string;
    score: number;
    total: number;
    percentage: number;
  }>;
  subjectStats: SubjectStat[];
  taskStats: {
    total: number;
    completed: number;
    pending: number;
    completionPct: number;
    minutesCompleted: number;
    minutesPlanned: number;
  };
  topicsNeedingRevision: Array<{
    topic: string;
    subject: string;
    reason: string;
    count: number;
  }>;
  strongSubjects: string[];
  weakSubjects: string[];
}

export interface AnalyticsInsight {
  headline: string;
  summary: string;
  suggestions: Array<{
    title: string;
    action: string;
    priority: 'high' | 'medium' | 'low';
  }>;
}
