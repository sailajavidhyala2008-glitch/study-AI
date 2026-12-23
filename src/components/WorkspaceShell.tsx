import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Home,
  Info,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Upload,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import type { WorkspaceTab } from './OverviewView.tsx';

interface WorkspaceShellProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  userEmail: string;
  userName: string;
  userPhoto?: string | null;
  isDemo: boolean;
  onSignOut: () => void;
  onGoHome: () => void;
  onSwitchToRealLogin: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'materials', label: 'Study Materials', icon: Upload },
  { id: 'summaries', label: 'AI Summaries', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'quizzes', label: 'Quizzes', icon: ListChecks },
  { id: 'planner', label: 'Study Planner', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export function WorkspaceShell({
  activeTab,
  onSelectTab,
  userEmail,
  userName,
  userPhoto,
  isDemo,
  onSignOut,
  onGoHome,
  onSwitchToRealLogin,
  children,
}: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Dashboard';

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#0F1E3D] text-white">
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={onGoHome}
          className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] rounded-md"
        >
          <BrandLogo inverted />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-md cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <button
          type="button"
          onClick={onGoHome}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Back to Home Page
        </button>

        <div className="flex items-center gap-3 px-2 pt-1">
          {userPhoto ? (
            <img
              src={userPhoto}
              alt={userName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/20"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#38BDF8]/20 text-[#38BDF8] font-bold text-xs flex items-center justify-center shrink-0">
              {(userName || 'S').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{userName}</p>
            <p className="text-[11px] text-slate-400 truncate">{userEmail}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {isDemo ? 'Exit Demo Mode' : 'Log Out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F1E3D]/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[268px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Context Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#0F1E3D] hover:bg-slate-100 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">StudyAI</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F1E3D] truncate">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isDemo && (
              <button
                type="button"
                onClick={onSwitchToRealLogin}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Sign In to Save Data
              </button>
            )}
          </div>
        </header>

        {/* Clearly Labelled Demo Banner */}
        {isDemo && (
          <div className="bg-[#E0F2FE] border-b border-[#BAE6FD] px-4 sm:px-8 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm text-[#0F1E3D]">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span>
                <strong>Sample Demo Mode:</strong> You are viewing static example study data, not live AI-generated results. Sign in with Google to upload files and generate real AI resources.
              </span>
            </div>
          </div>
        )}

        {/* Content Body */}
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
