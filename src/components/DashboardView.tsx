import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Flame,
  FolderKanban,
  HelpCircle,
  Languages,
  MailWarning,
  Map,
  MessageSquare,
  RefreshCw,
  User,
} from 'lucide-react';
import { AnimatedTaskCheck } from './AnimatedTaskCheck';
import type {
  CareerRecommendation,
  ModuleId,
  QuizAttempt,
  RoadmapPlan,
  SkillAssessmentResult,
  StudentProfile,
} from '../types';

interface DashboardViewProps {
  profile: StudentProfile;
  emailVerified: boolean;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
  assessment: SkillAssessmentResult | null;
  roadmap: RoadmapPlan | null;
  quizHistory: QuizAttempt[];
  careers: CareerRecommendation[];
  metrics: {
    totalDays: number;
    completedDays: number;
    overallCompletionPct: number;
    totalQuizzes: number;
    avgQuizScore: number;
    avgInterviewScore?: number;
    currentStreak?: number;
    unlockedBadgesCount?: number;
    todaysTasks: Array<{
      day: number;
      level: string;
      title: string;
      activity: string;
      estimatedMinutes: number;
      completed: boolean;
    }>;
  };
  onNavigate: (module: ModuleId) => void;
  onToggleTask: (dayNumber: number) => void;
}

const BANNER_URL = '/src/assets/images/skillforge_blueprint_banner_1797243995052.jpg';

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  emailVerified,
  onResendVerification,
  onRefreshVerification,
  assessment,
  roadmap,
  quizHistory,
  careers,
  metrics,
  onNavigate,
  onToggleTask,
}) => {
  const [bannerError, setBannerError] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);

  const isBrandNewStudent =
    !assessment && !roadmap && quizHistory.length === 0 && careers.length === 0;

  const nextPendingDay = roadmap?.days.find((d) => !d.completed);

  const handleResend = async () => {
    setVerifyLoading(true);
    setVerifyNotice('');
    try {
      await onResendVerification();
      setVerifyNotice(`Verification link re-sent to ${profile.email}.`);
    } catch (err) {
      setVerifyNotice(err instanceof Error ? err.message : 'Unable to send email.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleRefresh = async () => {
    setVerifyLoading(true);
    setVerifyNotice('');
    try {
      const ok = await onRefreshVerification();
      setVerifyNotice(
        ok
          ? 'Your student email is now verified.'
          : 'Email is not verified yet. Check your inbox and click the verification link.'
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Email Verification Notice (only when unverified) */}
      {!emailVerified && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <MailWarning className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-100">
                Verify your student email address ({profile.email})
              </p>
              <p className="text-xs text-amber-200/80">
                We sent a verification link when you registered. Confirming your email secures account recovery.
                {verifyNotice ? ` ${verifyNotice}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={verifyLoading}
              onClick={handleResend}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/20 text-amber-100 border border-amber-500/40 hover:bg-amber-500/30 whitespace-nowrap"
            >
              Resend Link
            </button>
            <button
              type="button"
              disabled={verifyLoading}
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${verifyLoading ? 'animate-spin' : ''}`} />
              <span>Check Status</span>
            </button>
          </div>
        </div>
      )}

      {/* Hero Welcome Banner */}
      <section className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#0D152B]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="text-blue-400 font-medium">SkillForge AI</span>
                <span aria-hidden="true">·</span>
                <span>{profile.college}</span>
                {profile.usn && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{profile.usn}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                Welcome, {profile.name}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {profile.branch} · Semester {profile.semester}
                {profile.careerGoal ? (
                  <>
                    {' '}
                    · Goal: <span className="text-white font-medium">{profile.careerGoal}</span>
                  </>
                ) : (
                  ' · Ready to begin your personalized skill development journey'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(!assessment ? 'assessment' : roadmap ? 'roadmap' : 'assessment')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-all whitespace-nowrap shrink-0"
              >
                <span>
                  {!assessment
                    ? 'Start Your First Skill Assessment'
                    : nextPendingDay
                    ? `Continue Day ${nextPendingDay.day}`
                    : 'Open 30-Day Roadmap'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-200 bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 transition-colors whitespace-nowrap shrink-0"
              >
                <User className="h-4 w-4 text-slate-300" />
                <span>Manage Profile</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[190px] lg:min-h-[240px] border-t lg:border-t-0 lg:border-l border-slate-800/80 overflow-hidden">
            {!bannerError ? (
              <img
                src={BANNER_URL}
                alt="SkillForge AI geometric engineering pathways"
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0B1430] via-[#121D3D] to-[#1A143D] flex items-center justify-center p-6">
                <Compass className="h-10 w-10 text-blue-400" />
              </div>
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0D152B]/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0D152B]/70 lg:via-transparent"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Brand-New Student Empty Onboarding Guide */}
      {isBrandNewStudent && (
        <section className="rounded-xl bg-[#0D152B] border border-blue-500/30 p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <h3 className="font-display text-xl font-bold text-white">
              Your Fresh Student Workspace is Ready
            </h3>
            <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
              No sample data has been preloaded. Follow these steps to build your personalized engineering roadmap and track real progress in Firestore:
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="text-left rounded-lg bg-[#080E1E] border border-slate-800 hover:border-blue-500/50 p-4 space-y-2 transition-colors"
            >
              <span className="font-mono text-xs font-semibold text-blue-400">Step 01</span>
              <p className="font-display text-base font-semibold text-white">
                Run AI Skill Assessment
              </p>
              <p className="text-xs text-slate-400">
                Enter your programming languages, technical skills, and career goals for Gemini analysis.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-left rounded-lg bg-[#080E1E] border border-slate-800 hover:border-blue-500/50 p-4 space-y-2 transition-colors"
            >
              <span className="font-mono text-xs font-semibold text-violet-400">Step 02</span>
              <p className="font-display text-base font-semibold text-white">
                Generate 30-Day Roadmap
              </p>
              <p className="text-xs text-slate-400">
                Build a day-by-day study plan tailored to your gaps and daily schedule.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="text-left rounded-lg bg-[#080E1E] border border-slate-800 hover:border-blue-500/50 p-4 space-y-2 transition-colors"
            >
              <span className="font-mono text-xs font-semibold text-emerald-400">Step 03</span>
              <p className="font-display text-base font-semibold text-white">
                Test Knowledge with Quizzes
              </p>
              <p className="text-xs text-slate-400">
                Take 5-question Gemini MCQs and build your verified quiz history.
              </p>
            </button>
          </div>
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Learning Progress</span>
            <Map className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {roadmap ? `${metrics.overallCompletionPct}%` : '0%'}
          </p>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300"
              style={{ width: `${metrics.overallCompletionPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Roadmap Tasks Done</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.completedDays}
            <span className="text-base font-normal text-slate-400"> / {metrics.totalDays || 0}</span>
          </p>
          <p className="text-xs text-slate-400 truncate">
            {roadmap ? roadmap.roadmapTitle : 'No roadmap generated yet'}
          </p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Quiz History</span>
            <HelpCircle className="h-4 w-4 text-violet-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.totalQuizzes > 0 ? `${metrics.avgQuizScore}%` : '—'}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {metrics.totalQuizzes} {metrics.totalQuizzes === 1 ? 'quiz' : 'quizzes'} completed
          </p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Skill Assessment Status</span>
            <Award className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {assessment ? `${assessment.overallReadinessScore}/100` : 'Not Run'}
          </p>
          <p className="text-xs text-slate-400 truncate">
            {assessment ? assessment.readinessLabel : 'Start your first skill diagnostic'}
          </p>
        </div>
      </section>

      {/* Advanced AI Tools Quick Access + Live Streak */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {(
          [
            {
              id: 'coding-mentor' as ModuleId,
              title: 'AI Coding Mentor',
              subtitle: 'C, C++, Java, Python, JS',
              icon: Code2,
              accent: 'text-blue-400',
            },
            {
              id: 'projects' as ModuleId,
              title: 'Project Ideas',
              subtitle: 'Mini & Major blueprints',
              icon: FolderKanban,
              accent: 'text-violet-400',
            },
            {
              id: 'interview' as ModuleId,
              title: 'Mock Interview',
              subtitle: 'Tech & HR evaluation',
              icon: MessageSquare,
              accent: 'text-emerald-400',
            },
            {
              id: 'english-coach' as ModuleId,
              title: 'English Coach',
              subtitle: 'Grammar, vocab & speech',
              icon: Languages,
              accent: 'text-sky-400',
            },
            {
              id: 'achievements' as ModuleId,
              title: `${metrics.currentStreak ?? 0}-Day Streak`,
              subtitle: `${metrics.unlockedBadgesCount ?? 0} badges unlocked`,
              icon: Flame,
              accent: 'text-amber-400',
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="text-left rounded-xl bg-[#0D152B] border border-slate-800/90 hover:border-blue-500/40 p-4 flex items-center gap-3 transition-colors"
            >
              <Icon className={`h-5 w-5 shrink-0 ${item.accent}`} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Main Two-Column Workspace */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Assessment Status & Career Recommendations */}
        <div className="xl:col-span-6 space-y-6">
          <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Skill Competencies & Readiness
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {assessment
                    ? 'From your latest saved Gemini skill assessment'
                    : 'Run AI Skill Assessment to benchmark your strengths and gaps'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assessment')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                {assessment ? 'Re-assess' : 'Start Assessment'}
              </button>
            </div>

            {assessment ? (
              <div className="space-y-4">
                {assessment.skillProficiencies.map((item) => (
                  <div key={item.domain} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-200">{item.domain}</span>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {item.currentScore}% · Target {item.targetScore}%
                      </span>
                    </div>
                    <div className="relative h-2 w-full rounded-full bg-slate-800/90 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300"
                        style={{ width: `${Math.min(100, item.currentScore)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center space-y-3">
                <Compass className="h-8 w-8 text-slate-500 mx-auto" />
                <p className="text-sm text-slate-400">
                  No skill assessment recorded for your account yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('assessment')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500"
                >
                  Run AI Skill Assessment
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Career Recommendations
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  AI-matched technology career paths for your profile
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('careers')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                Explore Careers
              </button>
            </div>

            {careers.length > 0 ? (
              <div className="divide-y divide-slate-800/80">
                {careers.slice(0, 3).map((c) => (
                  <div key={c.roleTitle} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{c.roleTitle}</p>
                      <p className="text-xs text-slate-400 truncate">
                        Requires: {c.requiredSkills.slice(0, 4).join(', ')}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-blue-400 tabular-nums shrink-0">
                      {c.matchPercentage}% fit
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-5 text-center space-y-2.5">
                <Briefcase className="h-7 w-7 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-400">
                  Run Career Recommendations to discover roles matching your engineering skills.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Daily Learning Tasks + Recent Quizzes */}
        <div className="xl:col-span-6 space-y-6">
          <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Daily Learning Tasks
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Synced directly with your Firestore 30-day roadmap
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                View Roadmap
              </button>
            </div>

            {metrics.todaysTasks.length > 0 ? (
              <div className="divide-y divide-slate-800/80">
                {metrics.todaysTasks.map((task) => (
                  <div
                    key={task.day}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5"
                  >
                    <div className="mt-0.5 shrink-0">
                      <AnimatedTaskCheck
                        size="sm"
                        completed={task.completed}
                        onToggle={() => onToggleTask(task.day)}
                        ariaLabel={
                          task.completed
                            ? `Mark Day ${task.day} incomplete`
                            : `Mark Day ${task.day} completed`
                        }
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-sm font-medium transition-colors duration-200 ${
                            task.completed ? 'line-through text-slate-500' : 'text-white'
                          }`}
                        >
                          Day {task.day}: {task.title}
                        </p>
                        <span className="font-mono text-xs text-slate-400 whitespace-nowrap tabular-nums">
                          {task.estimatedMinutes} min
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{task.activity}</p>
                      <p className="text-xs text-slate-500">
                        {task.level} · {task.completed ? 'Completed' : 'Pending'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center space-y-3">
                <BookOpen className="h-8 w-8 text-slate-500 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-white">No learning roadmap created yet</p>
                  <p className="text-xs text-slate-400">
                    Generate a personalized 30-day learning roadmap to unlock daily tasks.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500"
                >
                  Create 30-Day Roadmap
                </button>
              </div>
            )}
          </div>

          {/* Quiz History Snapshot */}
          <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Recent Quiz History
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Your evaluated 5-question Gemini quizzes
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                Take Quiz
              </button>
            </div>

            {quizHistory.length > 0 ? (
              <div className="divide-y divide-slate-800/80">
                {quizHistory.slice(0, 4).map((q) => (
                  <div key={q.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{q.subject}</p>
                      <p className="text-xs text-slate-400">
                        {q.programmingLanguage} · {q.difficulty}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-white tabular-nums shrink-0">
                      {q.score}/{q.totalQuestions} ({q.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">
                No quizzes attempted yet. Visit AI Quiz Lab to test your engineering skills.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
