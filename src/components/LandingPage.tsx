import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FileUp,
  Layers,
  ListChecks,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onTryDemo: () => void;
  isAuthenticated: boolean;
  onOpenDashboard: () => void;
}

const FEATURE_CARDS = [
  {
    number: '01',
    title: 'AI Summary Generator',
    description:
      'Turn dense PDF chapters and lecture notes into short reviews or detailed guides organized by headings, bullet points, highlighted concepts, and plain-English explanations.',
    image: '/src/assets/images/feature_summary_notes_1798029061449.jpg',
    icon: BookOpen,
    accent: 'text-[#6D28D9]',
    span: 'lg:col-span-7',
  },
  {
    number: '02',
    title: 'Interactive Flashcard Decks',
    description:
      'Generate active-recall Q&A cards directly from your uploaded documents. Flip smoothly to check answers and tag cards as Known or Need Revision.',
    image: '/src/assets/images/feature_flashcards_deck_1798029061365.jpg',
    icon: Layers,
    accent: 'text-[#0284C7]',
    span: 'lg:col-span-5',
  },
  {
    number: '03',
    title: 'Personalised Study Planner',
    description:
      'Enter your subjects, topics, and exam dates to build a balanced daily timetable that splits heavy chapters into focused sessions with completion tracking.',
    image: '/src/assets/images/feature_study_planner_1798029059923.jpg',
    icon: CalendarDays,
    accent: 'text-[#0F1E3D]',
    span: 'lg:col-span-5',
  },
  {
    number: '04',
    title: 'Quizzes & Performance Analytics',
    description:
      'Practice with four-option multiple-choice quizzes, get instant explanations, track quiz history over time, and spot strong or weak subjects at a glance.',
    image: '/src/assets/images/feature_quiz_analytics_1798029059656.jpg',
    icon: BarChart3,
    accent: 'text-[#6D28D9]',
    span: 'lg:col-span-7',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '1',
    title: 'Upload your course materials',
    description: 'Drag and drop PDF, DOCX, or TXT lecture files. StudyAI extracts clean study text safely in seconds.',
    icon: FileUp,
  },
  {
    step: '2',
    title: 'Generate active learning tools',
    description: 'Create structured summaries, flippable flashcards, and four-option practice quizzes grounded in your own notes.',
    icon: ListChecks,
  },
  {
    step: '3',
    title: 'Plan exams and track mastery',
    description: 'Follow your tailored daily study timetable and use real quiz charts to focus revision where it matters most.',
    icon: CheckCircle2,
  },
];

export function LandingPage({
  onGetStarted,
  onLogin,
  onTryDemo,
  isAuthenticated,
  onOpenDashboard,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F1E3D] flex flex-col">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded-md">
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-[#0F1E3D] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#0F1E3D] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <button
              type="button"
              onClick={isAuthenticated ? onOpenDashboard : onTryDemo}
              className="hover:text-[#0F1E3D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demo Preview
            </button>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onLogin}
                className="hover:text-[#0F1E3D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Log In
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={isAuthenticated ? onOpenDashboard : onGetStarted}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-[#172B54] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-[#0F1E3D] hover:bg-slate-100 cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-3">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700"
            >
              How It Works
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (isAuthenticated) onOpenDashboard();
                else onTryDemo();
              }}
              className="block w-full text-left py-2 text-sm font-medium text-slate-700"
            >
              Demo Preview
            </button>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogin();
                }}
                className="block w-full text-left py-2 text-sm font-medium text-slate-700"
              >
                Log In
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (isAuthenticated) onOpenDashboard();
                else onGetStarted();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#6D28D9] tracking-wide mb-4">
                Your Personal AI Study Assistant
              </p>
              <h1
                className="font-display font-bold text-[#0F1E3D] tracking-tight leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4rem)', textWrap: 'balance' }}
              >
                Study Smarter, Not Harder.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[54ch] mb-8">
                Upload your lecture PDFs, Word documents, or class notes. StudyAI organizes them into clear summaries, interactive flashcards, practice quizzes, personalised exam schedules, and progress analytics in one calm workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={isAuthenticated ? onOpenDashboard : onGetStarted}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2"
                >
                  {isAuthenticated ? 'Go to Dashboard' : 'Get Started'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:border-[#0F1E3D] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>Supports PDF, DOCX &amp; TXT</span>
                <span aria-hidden="true">·</span>
                <span>Private per-student workspace</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onTryDemo}
                  className="font-semibold text-[#0284C7] hover:underline cursor-pointer"
                >
                  Explore sample demo mode
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 bg-[#E0F2FE]">
                <img
                  src="/src/assets/images/hero_study_workspace_1798029059292.jpg"
                  alt="Organized student study desk with notebook, laptop, and color-coded study cards"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width compact capability strip */}
          <div className="mt-14 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-display text-2xl font-bold text-[#0F1E3D] tabular-nums">3 Formats</p>
              <p className="text-sm text-slate-600 mt-1">PDF, DOCX, and TXT text extraction</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#6D28D9] tabular-nums">2 Modes</p>
              <p className="text-sm text-slate-600 mt-1">Short review or detailed summaries</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#0284C7] tabular-nums">4 Options</p>
              <p className="text-sm text-slate-600 mt-1">Auto-graded MCQ quizzes with feedback</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#0F1E3D] tabular-nums">100% Synced</p>
              <p className="text-sm text-slate-600 mt-1">Saved to your personal database</p>
            </div>
          </div>
        </section>

        {/* Key Features Bento Grid */}
        <section id="features" className="bg-white border-y border-slate-200/80 py-20 lg:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-semibold text-[#0284C7] mb-2">Platform Capabilities</p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-[#0F1E3D] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Everything you need from lecture file to exam readiness
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Replace scattered notes, manual flashcards, and last-minute cramming with one connected study workflow built for college students.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {FEATURE_CARDS.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.number}
                    className={`${feature.span} group flex flex-col rounded-2xl border border-slate-200 bg-[#F7F9FC] overflow-hidden transition-colors hover:border-[#6D28D9]/40`}
                  >
                    <div className="aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-[#E0F2FE] border-b border-slate-200/80">
                      <img
                        src={feature.image}
                        alt={feature.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-6 sm:p-8 flex-1 flex flex-col">
                      <div className="flex items-center gap-3 text-xs font-medium text-slate-500 mb-3">
                        <span className={`font-mono tabular-nums font-semibold ${feature.accent}`}>
                          {feature.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <Icon className={`w-4 h-4 ${feature.accent}`} />
                        <span>Core Study Tool</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#0F1E3D] mb-2.5">
                        {feature.title}
                      </h3>
                      <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4">
              <p className="text-sm font-semibold text-[#6D28D9] mb-2">How It Works</p>
              <h2
                className="font-display text-3xl font-bold text-[#0F1E3D] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Three steps to calmer exam preparation
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                Every student account stays private. Summaries, quiz history, flashcard mastery, and study timetables are stored separately in the database so you can pick up right where you left off.
              </p>
            </div>

            <div className="lg:col-span-8 divide-y divide-slate-200 border-y border-slate-200">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="py-7 flex items-start gap-5">
                    <div className="w-11 h-11 rounded-xl bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center shrink-0 font-display font-bold tabular-nums">
                      0{item.step}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-[#0F1E3D] flex items-center gap-2">
                        <span>{item.title}</span>
                        <Icon className="w-4 h-4 text-[#0284C7] shrink-0" />
                      </h3>
                      <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA Band */}
        <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-20">
          <div className="rounded-2xl bg-[#0F1E3D] text-white p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to organize your semester?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Create your personal StudyAI workspace or preview the interactive dashboard with sample course data before uploading your first file.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={isAuthenticated ? onOpenDashboard : onGetStarted}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#7C3AED] hover:bg-[#6D28D9] text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onTryDemo}
                className="inline-flex items-center px-6 py-3 text-sm font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Try Sample Demo
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <BrandLogo />
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-[#0F1E3D]">Features</a>
            <a href="#how-it-works" className="hover:text-[#0F1E3D]">How It Works</a>
            <button type="button" onClick={onLogin} className="hover:text-[#0F1E3D] cursor-pointer">
              Sign In
            </button>
          </div>
          <p className="text-xs text-slate-400">StudyAI · Personal Learning Assistant</p>
        </div>
      </footer>
    </div>
  );
}
