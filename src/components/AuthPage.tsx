import { useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import { signInWithGoogle } from '../lib/firebase.ts';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  onBack: () => void;
  onSuccess: () => void;
  onEnterDemo: () => void;
}

export function AuthPage({ initialMode, onBack, onSuccess, onEnterDemo }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onSuccess();
    } catch (err: unknown) {
      console.error('Google sign-in failed:', err);
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Browser blocked the sign-in popup. Please allow popups for this site and retry.');
      } else {
        setError('Unable to sign in right now. You can retry or explore the clearly labelled Sample Demo Mode.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Narrative Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#0F1E3D] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors cursor-pointer mb-10"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <BrandLogo inverted />
          <h1 className="font-display text-3xl font-bold tracking-tight mt-10 leading-tight">
            {mode === 'signup'
              ? 'Create your personal StudyAI workspace.'
              : 'Welcome back to StudyAI.'}
          </h1>
          <p className="mt-4 text-slate-300 leading-relaxed text-[15px]">
            Every student account keeps uploaded study documents, summaries, flashcards, quiz history, and timetables strictly separate and synced across sessions.
          </p>

          <ul className="mt-8 space-y-4 text-sm text-slate-200">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0 mt-0.5" />
              <span>Upload PDF, DOCX, and TXT lecture materials securely.</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#A78BFA] shrink-0 mt-0.5" />
              <span>Generate structured summaries, flashcards, and practice quizzes with AI.</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0 mt-0.5" />
              <span>Track strong subjects, weak topics, and daily exam plans.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl overflow-hidden border border-white/10 mt-10 aspect-[16/9] bg-[#172B54]">
          <img
            src="/src/assets/images/hero_study_workspace_1798029059292.jpg"
            alt="StudyAI workspace preview"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-90"
          />
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-between mb-8">
            <BrandLogo />
            <button
              type="button"
              onClick={onBack}
              className="text-sm text-slate-600 hover:text-[#0F1E3D] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              Home
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-9">
            {/* Segmented Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-7">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#0F1E3D] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F1E3D]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-[#0F1E3D] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F1E3D]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold text-[#0F1E3D]">
              {mode === 'signup' ? 'Create your student account' : 'Sign in to your account'}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {mode === 'signup'
                ? 'Continue with Google to initialize your private cloud study space.'
                : 'Sign in with Google to access your saved materials, quizzes, and planner.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="mt-6 w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:border-[#0F1E3D] hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#6D28D9]" />
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              <span>
                {loading
                  ? 'Connecting...'
                  : mode === 'signup'
                    ? 'Sign up with Google'
                    : 'Continue with Google'}
              </span>
            </button>

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs text-slate-400">or preview first</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#6D28D9] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-lg transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Open Sample Demo Mode
            </button>

            <div className="mt-6 flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
              <span>
                Authentication is managed securely with Google Sign-In. Sample Demo Mode uses static example data and is clearly labelled throughout the dashboard.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
