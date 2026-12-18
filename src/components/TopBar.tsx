import React from 'react';
import { Menu } from 'lucide-react';
import type { ModuleId, StudentProfile } from '../types';

interface TopBarProps {
  activeModule: ModuleId;
  profile: StudentProfile;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
}

const MODULE_TITLES: Record<ModuleId, string> = {
  dashboard: 'Student Dashboard',
  assessment: 'AI Skill Assessment',
  roadmap: '30-Day Learning Roadmap',
  'coding-mentor': 'AI Coding Mentor',
  projects: 'AI Project Idea Generator',
  interview: 'AI Mock Interview',
  'english-coach': 'English Communication Coach',
  quiz: 'AI Quiz Lab',
  careers: 'Career Recommendations',
  achievements: 'Skill Streak & Achievements',
  progress: 'Progress Tracker',
  profile: 'Student Profile',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeModule,
  profile,
  onOpenMobileMenu,
  onPrimaryAction,
  primaryActionLabel,
}) => {
  return (
    <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-[#080F22]/90 backdrop-blur-sm flex items-center justify-between gap-4 sm:gap-8 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-medium text-slate-400 hidden sm:inline whitespace-nowrap">
            SkillForge AI
          </span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate">
            {MODULE_TITLES[activeModule]}
          </h1>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 truncate">
        <span className="text-slate-300 font-medium truncate max-w-[200px]">
          {profile.college}
        </span>
        <span aria-hidden="true">·</span>
        <span className="whitespace-nowrap">Semester {profile.semester}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums whitespace-nowrap">
          {profile.skills.length + profile.programmingLanguages.length} Skills
        </span>
      </div>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-all whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {primaryActionLabel}
        </button>
      </div>
    </header>
  );
};
