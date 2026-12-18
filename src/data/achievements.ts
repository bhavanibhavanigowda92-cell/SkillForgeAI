import type { ActivityCounts, StudentAchievementsRecord } from '../types';

export interface AchievementBadgeDef {
  id: string;
  title: string;
  category: 'Core' | 'Streak' | 'Mastery' | 'Communication';
  description: string;
  requirementLabel: string;
  target: number;
  getCurrent: (ctx: BadgeEvalContext) => number;
}

export interface BadgeEvalContext {
  currentStreak: number;
  longestStreak: number;
  totalActivities: number;
  counts: ActivityCounts;
  completedRoadmapDays: number;
  bestQuizScore: number;
  bestInterviewScore: number;
  distinctModulesUsed: number;
}

export const EMPTY_ACTIVITY_COUNTS: ActivityCounts = {
  assessments: 0,
  roadmaps: 0,
  roadmapDaysCompleted: 0,
  quizzes: 0,
  careers: 0,
  codingReviews: 0,
  projectIdeas: 0,
  mockInterviews: 0,
  englishPractices: 0,
};

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeLiveStreak(activeDates: string[]): {
  currentStreak: number;
  longestStreak: number;
} {
  if (!activeDates.length) {
    return { currentStreak: 0, longestStreak: 0 };
  }
  const uniqueSorted = Array.from(new Set(activeDates)).sort();
  let longest = 1;
  let running = 1;

  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = new Date(`${uniqueSorted[i - 1]}T00:00:00`);
    const curr = new Date(`${uniqueSorted[i]}T00:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  const today = getTodayDateKey();
  const yesterday = getYesterdayDateKey();
  const latest = uniqueSorted[uniqueSorted.length - 1];
  let current = 0;

  if (latest === today || latest === yesterday) {
    current = 1;
    for (let i = uniqueSorted.length - 1; i > 0; i--) {
      const curr = new Date(`${uniqueSorted[i]}T00:00:00`);
      const prev = new Date(`${uniqueSorted[i - 1]}T00:00:00`);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        current += 1;
      } else {
        break;
      }
    }
  }

  return { currentStreak: current, longestStreak: Math.max(longest, current) };
}

export const ACHIEVEMENT_BADGES: AchievementBadgeDef[] = [
  {
    id: 'first-assessment',
    title: 'Self-Aware Engineer',
    category: 'Core',
    description: 'Complete your first AI Skill Assessment to map your strengths and gaps.',
    requirementLabel: '1 assessment',
    target: 1,
    getCurrent: (c) => c.counts.assessments,
  },
  {
    id: 'first-roadmap',
    title: 'Pathfinder',
    category: 'Core',
    description: 'Generate your personalized 30-day engineering learning roadmap.',
    requirementLabel: '1 roadmap',
    target: 1,
    getCurrent: (c) => c.counts.roadmaps,
  },
  {
    id: 'roadmap-5-days',
    title: 'Momentum Builder',
    category: 'Core',
    description: 'Complete 5 daily tasks in your 30-day learning roadmap.',
    requirementLabel: '5 days completed',
    target: 5,
    getCurrent: (c) => c.completedRoadmapDays,
  },
  {
    id: 'roadmap-15-days',
    title: 'Halfway Hero',
    category: 'Mastery',
    description: 'Complete 15 days of your structured 30-day learning roadmap.',
    requirementLabel: '15 days completed',
    target: 15,
    getCurrent: (c) => c.completedRoadmapDays,
  },
  {
    id: 'roadmap-30-days',
    title: 'Roadmap Finisher',
    category: 'Mastery',
    description: 'Complete all 30 days of a personalized learning roadmap.',
    requirementLabel: '30 days completed',
    target: 30,
    getCurrent: (c) => c.completedRoadmapDays,
  },
  {
    id: 'first-quiz',
    title: 'Quiz Challenger',
    category: 'Mastery',
    description: 'Attempt your first AI-generated technical quiz.',
    requirementLabel: '1 quiz completed',
    target: 1,
    getCurrent: (c) => c.counts.quizzes,
  },
  {
    id: 'quiz-ace',
    title: 'Precision Scholar',
    category: 'Mastery',
    description: 'Score 80% or higher on any technical quiz.',
    requirementLabel: '80%+ quiz score',
    target: 80,
    getCurrent: (c) => c.bestQuizScore,
  },
  {
    id: 'code-debugger',
    title: 'Bug Hunter',
    category: 'Mastery',
    description: 'Analyze code line by line with the AI Coding Mentor.',
    requirementLabel: '1 code review',
    target: 1,
    getCurrent: (c) => c.counts.codingReviews,
  },
  {
    id: 'code-mentor-5',
    title: 'Clean Code Practitioner',
    category: 'Mastery',
    description: 'Complete 5 code mentoring reviews across your coursework.',
    requirementLabel: '5 code reviews',
    target: 5,
    getCurrent: (c) => c.counts.codingReviews,
  },
  {
    id: 'project-architect',
    title: 'Project Architect',
    category: 'Core',
    description: 'Generate an engineering mini-project or major-project blueprint.',
    requirementLabel: '1 project batch',
    target: 1,
    getCurrent: (c) => c.counts.projectIdeas,
  },
  {
    id: 'interview-ready',
    title: 'Interview Contender',
    category: 'Communication',
    description: 'Complete your first evaluated AI Mock Interview.',
    requirementLabel: '1 mock interview',
    target: 1,
    getCurrent: (c) => c.counts.mockInterviews,
  },
  {
    id: 'interview-pro',
    title: 'Strong Hire Signal',
    category: 'Communication',
    description: 'Score 75% or higher in an evaluated mock interview.',
    requirementLabel: '75%+ interview score',
    target: 75,
    getCurrent: (c) => c.bestInterviewScore,
  },
  {
    id: 'english-coach-1',
    title: 'Clear Communicator',
    category: 'Communication',
    description: 'Complete a grammar, daily vocabulary, or interview English session.',
    requirementLabel: '1 English session',
    target: 1,
    getCurrent: (c) => c.counts.englishPractices,
  },
  {
    id: 'streak-3',
    title: '3-Day Spark',
    category: 'Streak',
    description: 'Learn and complete activities 3 consecutive days in a row.',
    requirementLabel: '3-day streak',
    target: 3,
    getCurrent: (c) => c.longestStreak,
  },
  {
    id: 'streak-7',
    title: '7-Day Discipline',
    category: 'Streak',
    description: 'Maintain an unbroken 7-day engineering learning streak.',
    requirementLabel: '7-day streak',
    target: 7,
    getCurrent: (c) => c.longestStreak,
  },
  {
    id: 'streak-14',
    title: 'Fortnight Focus',
    category: 'Streak',
    description: 'Stay active for 14 consecutive days of skill development.',
    requirementLabel: '14-day streak',
    target: 14,
    getCurrent: (c) => c.longestStreak,
  },
  {
    id: 'polymath-5',
    title: 'Well-Rounded Engineer',
    category: 'Core',
    description: 'Use at least 5 distinct SkillForge AI modules in your account.',
    requirementLabel: '5 active modules',
    target: 5,
    getCurrent: (c) => c.distinctModulesUsed,
  },
];

export function evaluateUnlockedBadgeIds(
  existingUnlocked: string[],
  ctx: BadgeEvalContext
): string[] {
  const unlocked = new Set(existingUnlocked);
  for (const badge of ACHIEVEMENT_BADGES) {
    if (badge.getCurrent(ctx) >= badge.target) {
      unlocked.add(badge.id);
    }
  }
  return Array.from(unlocked).slice(0, 40);
}

export function countDistinctModules(counts: ActivityCounts): number {
  let n = 0;
  if (counts.assessments > 0) n++;
  if (counts.roadmaps > 0 || counts.roadmapDaysCompleted > 0) n++;
  if (counts.quizzes > 0) n++;
  if (counts.careers > 0) n++;
  if (counts.codingReviews > 0) n++;
  if (counts.projectIdeas > 0) n++;
  if (counts.mockInterviews > 0) n++;
  if (counts.englishPractices > 0) n++;
  return n;
}

export function createEmptyAchievementsRecord(uid: string): StudentAchievementsRecord {
  return {
    id: 'tracker',
    uid,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: '',
    activeDates: [],
    unlockedBadgeIds: [],
    totalActivities: 0,
    activityCounts: { ...EMPTY_ACTIVITY_COUNTS },
  };
}
