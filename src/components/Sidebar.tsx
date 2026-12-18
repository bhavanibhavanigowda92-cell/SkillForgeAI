import React from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  Code2,
  Compass,
  FolderKanban,
  HelpCircle,
  Languages,
  LayoutDashboard,
  LogOut,
  Map,
  MessageSquare,
  User,
  X,
} from 'lucide-react';
import type { ModuleId, StudentProfile } from '../types';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  profile: StudentProfile;
  overallCompletionPct: number;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assessment', label: 'Skill Assessment', icon: Compass },
  { id: 'roadmap', label: 'Learning Roadmap', icon: Map },
  { id: 'coding-mentor', label: 'AI Coding Mentor', icon: Code2 },
  { id: 'projects', label: 'Project Ideas', icon: FolderKanban },
  { id: 'interview', label: 'Mock Interview', icon: MessageSquare },
  { id: 'english-coach', label: 'English Coach', icon: Languages },
  { id: 'quiz', label: 'AI Quiz Lab', icon: HelpCircle },
  { id: 'careers', label: 'Career Paths', icon: Briefcase },
  { id: 'achievements', label: 'Streaks & Badges', icon: Award },
  { id: 'progress', label: 'Progress Tracker', icon: BarChart3 },
  { id: 'profile', label: 'Student Profile', icon: User },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  profile,
  overallCompletionPct,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (id: ModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0A1124] border-r border-slate-800/80 w-[264px]">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white font-bold text-sm shrink-0">
            SF
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            SkillForge AI
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 text-slate-400 hover:text-white rounded-lg"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Module Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main modules">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/20 to-violet-600/20 text-white border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Student Account Summary & Logout */}
      <div className="p-4 border-t border-slate-800/80 space-y-3 shrink-0">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Roadmap Progress</span>
            <span className="font-mono tabular-nums text-slate-200 font-medium">
              {overallCompletionPct}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300"
              style={{ width: `${overallCompletionPct}%` }}
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleSelect('profile')}
            className="min-w-0 text-left hover:opacity-85 transition-opacity"
          >
            <p className="text-sm font-semibold text-white truncate">{profile.name}</p>
            <p className="text-xs text-slate-400 truncate">
              Sem {profile.semester} · {profile.branch.split('(')[0].trim()}
            </p>
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-950/40 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
