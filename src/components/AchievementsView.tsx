import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Flame, Lock, Trophy } from 'lucide-react';
import {
  ACHIEVEMENT_BADGES,
  countDistinctModules,
  EMPTY_ACTIVITY_COUNTS,
  evaluateUnlockedBadgeIds,
} from '../data/achievements';
import type {
  MockInterviewSession,
  ModuleId,
  QuizAttempt,
  RoadmapPlan,
  StudentAchievementsRecord,
} from '../types';

interface AchievementsViewProps {
  achievements: StudentAchievementsRecord | null;
  roadmap: RoadmapPlan | null;
  quizHistory: QuizAttempt[];
  interviews: MockInterviewSession[];
  onNavigate: (module: ModuleId) => void;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  achievements,
  roadmap,
  quizHistory,
  interviews,
  onNavigate,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<
    'All' | 'Core' | 'Streak' | 'Mastery' | 'Communication'
  >('All');

  const counts = achievements?.activityCounts ?? EMPTY_ACTIVITY_COUNTS;
  const completedRoadmapDays = Math.max(
    counts.roadmapDaysCompleted,
    roadmap ? roadmap.days.filter((d) => d.completed).length : 0
  );
  const bestQuizScore = Math.max(0, ...quizHistory.map((q) => q.percentage));
  const bestInterviewScore = Math.max(0, ...interviews.map((i) => i.overallScore));
  const distinctModulesUsed = countDistinctModules(counts);

  const evalCtx = useMemo(
    () => ({
      currentStreak: achievements?.currentStreak ?? 0,
      longestStreak: achievements?.longestStreak ?? 0,
      totalActivities: achievements?.totalActivities ?? 0,
      counts,
      completedRoadmapDays,
      bestQuizScore,
      bestInterviewScore,
      distinctModulesUsed,
    }),
    [
      achievements,
      counts,
      completedRoadmapDays,
      bestQuizScore,
      bestInterviewScore,
      distinctModulesUsed,
    ]
  );

  const unlockedSet = useMemo(() => {
    const ids = evaluateUnlockedBadgeIds(achievements?.unlockedBadgeIds || [], evalCtx);
    return new Set(ids);
  }, [achievements, evalCtx]);

  const last30Days = useMemo(() => {
    const activeSet = new Set(achievements?.activeDates || []);
    const result: Array<{ key: string; label: string; active: boolean }> = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      result.push({ key, label, active: activeSet.has(key) });
    }
    return result;
  }, [achievements]);

  const filteredBadges = useMemo(() => {
    if (categoryFilter === 'All') return ACHIEVEMENT_BADGES;
    return ACHIEVEMENT_BADGES.filter((b) => b.category === categoryFilter);
  }, [categoryFilter]);

  const unlockedCount = ACHIEVEMENT_BADGES.filter((b) => unlockedSet.has(b.id)).length;

  const milestones = [
    { label: 'Skill Assessments', value: counts.assessments, target: 'assessment' as ModuleId },
    { label: 'Roadmap Days Done', value: completedRoadmapDays, target: 'roadmap' as ModuleId },
    { label: 'Quizzes Taken', value: counts.quizzes, target: 'quiz' as ModuleId },
    { label: 'Code Mentor Reviews', value: counts.codingReviews, target: 'coding-mentor' as ModuleId },
    { label: 'Project Idea Batches', value: counts.projectIdeas, target: 'projects' as ModuleId },
    { label: 'Mock Interviews', value: counts.mockInterviews, target: 'interview' as ModuleId },
    { label: 'English Sessions', value: counts.englishPractices, target: 'english-coach' as ModuleId },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {evalCtx.currentStreak}
            <span className="text-sm font-normal text-slate-400 ml-1.5">
              {evalCtx.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="text-xs text-slate-400">Active consecutive learning days</p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Longest Streak</span>
            <Trophy className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {evalCtx.longestStreak}
            <span className="text-sm font-normal text-slate-400 ml-1.5">
              {evalCtx.longestStreak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="text-xs text-slate-400">Personal record saved in Firestore</p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Badges Unlocked</span>
            <Award className="h-4 w-4 text-violet-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {unlockedCount}
            <span className="text-base font-normal text-slate-400">
              {' '}
              / {ACHIEVEMENT_BADGES.length}
            </span>
          </p>
          <p className="text-xs text-slate-400">Earned purely from your real actions</p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Logged Activities</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {evalCtx.totalActivities}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            Across {distinctModulesUsed} active modules
          </p>
        </div>
      </div>

      {/* 30-Day Activity Heatmap & Milestones */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                30-Day Learning Activity Map
              </h2>
              <p className="text-xs text-slate-400">
                Highlighted days reflect verified actions saved under your student account
              </p>
            </div>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {last30Days.filter((d) => d.active).length} / 30 active days
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
            {last30Days.map((day) => (
              <div
                key={day.key}
                title={`${day.label}: ${day.active ? 'Active' : 'No activity logged'}`}
                className={`h-10 rounded-lg border flex flex-col items-center justify-center transition-colors ${
                  day.active
                    ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-200'
                    : 'bg-[#080E1E] border-slate-800 text-slate-500'
                }`}
              >
                <span className="font-mono text-[10px] tabular-nums">
                  {day.key.slice(8)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">
            Activity Milestones
          </h2>
          <div className="divide-y divide-slate-800/80">
            {milestones.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => onNavigate(m.target)}
                className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:text-blue-300 transition-colors"
              >
                <span className="text-xs sm:text-sm text-slate-300">{m.label}</span>
                <span className="font-mono text-sm font-semibold text-white tabular-nums">
                  {m.value}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Achievement Badges Grid */}
      <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Achievement Badges
            </h2>
            <p className="text-xs text-slate-400">
              Complete real tasks across SkillForge AI to unlock every engineering badge
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-[#080E1E] border border-slate-800 p-1 rounded-lg">
            {(['All', 'Core', 'Streak', 'Mastery', 'Communication'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-blue-600/25 text-white border border-blue-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBadges.map((badge) => {
            const isUnlocked = unlockedSet.has(badge.id);
            const current = Math.min(badge.target, badge.getCurrent(evalCtx));
            const pct = Math.min(100, Math.round((current / badge.target) * 100));

            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-5 space-y-3 transition-colors ${
                  isUnlocked
                    ? 'bg-emerald-950/20 border-emerald-500/40'
                    : 'bg-[#080E1E] border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-medium text-slate-400">{badge.category}</p>
                    <h3 className="font-display text-base font-semibold text-white">
                      {badge.title}
                    </h3>
                  </div>
                  {isUnlocked ? (
                    <Award className="h-5 w-5 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="h-4 w-4 text-slate-500 shrink-0" />
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{badge.description}</p>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={isUnlocked ? 'text-emerald-300 font-medium' : 'text-slate-400'}>
                      {isUnlocked ? 'Unlocked' : badge.requirementLabel}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {current} / {badge.target}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isUnlocked
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-blue-500 to-violet-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
