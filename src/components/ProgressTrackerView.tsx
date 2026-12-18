import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type {
  CareerRecommendation,
  ModuleId,
  QuizAttempt,
  RoadmapLevel,
  RoadmapPlan,
  SkillAssessmentResult,
  StudentProfile,
} from '../types';

interface ProgressTrackerViewProps {
  profile: StudentProfile;
  assessment: SkillAssessmentResult | null;
  roadmap: RoadmapPlan | null;
  quizHistory: QuizAttempt[];
  careers: CareerRecommendation[];
  metrics: {
    totalDays: number;
    completedDays: number;
    overallCompletionPct: number;
    phaseStats: Record<
      RoadmapLevel,
      { level: RoadmapLevel; total: number; completed: number; pct: number }
    >;
    totalQuizzes: number;
    avgQuizScore: number;
    totalStudyMinutesDone: number;
  };
  onToggleDay: (dayNumber: number) => Promise<void>;
  onNavigate: (module: ModuleId) => void;
}

const GRID_SPARKS = [
  { angle: -115, dist: 18, color: '#3B82F6' },
  { angle: -65, dist: 20, color: '#10B981' },
  { angle: -20, dist: 19, color: '#8B5CF6' },
  { angle: 25, dist: 18, color: '#34D399' },
  { angle: 120, dist: 19, color: '#60A5FA' },
  { angle: 165, dist: 18, color: '#A78BFA' },
];

interface AnimatedGridCellProps {
  dayNumber: number;
  title: string;
  completed: boolean;
  onToggle: () => void;
}

const AnimatedGridCell: React.FC<AnimatedGridCellProps> = ({
  dayNumber,
  title,
  completed,
  onToggle,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [burstKey, setBurstKey] = useState(0);
  const prevCompleted = useRef(completed);

  useEffect(() => {
    if (!prevCompleted.current && completed) {
      setBurstKey((k) => k + 1);
    }
    prevCompleted.current = completed;
  }, [completed]);

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      title={`Day ${dayNumber}: ${title}`}
      animate={{
        scale: completed && burstKey > 0 && !prefersReducedMotion ? [1, 1.04, 1] : 1,
      }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={`relative text-left rounded-lg border p-3 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        completed
          ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-100'
          : 'bg-[#080E1E] border-slate-800 text-slate-300 hover:border-slate-600'
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="font-mono text-xs font-semibold tabular-nums">
          D{String(dayNumber).padStart(2, '0')}
        </span>

        <span className="relative inline-flex items-center justify-center h-4 w-4 shrink-0">
          <AnimatePresence>
            {burstKey > 0 && completed && !prefersReducedMotion && (
              <React.Fragment key={burstKey}>
                <motion.span
                  initial={{ scale: 0.7, opacity: 0.75 }}
                  animate={{ scale: 2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute inset-0 rounded-full border border-emerald-400"
                  aria-hidden="true"
                />
                {GRID_SPARKS.map((spark, idx) => {
                  const rad = (spark.angle * Math.PI) / 180;
                  return (
                    <motion.span
                      key={idx}
                      initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                      animate={{
                        x: Math.cos(rad) * spark.dist,
                        y: Math.sin(rad) * spark.dist,
                        scale: [0.6, 1.1, 0.2],
                        opacity: [1, 1, 0],
                      }}
                      transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                      style={{ backgroundColor: spark.color }}
                      className="pointer-events-none absolute h-1 w-1 rounded-full z-20"
                      aria-hidden="true"
                    />
                  );
                })}
              </React.Fragment>
            )}
          </AnimatePresence>

          <span
            className={`flex items-center justify-center h-3.5 w-3.5 rounded-full border transition-colors duration-200 ${
              completed
                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                : 'border-slate-600 text-transparent'
            }`}
          >
            <svg viewBox="0 0 16 16" fill="none" className="h-2.5 w-2.5" aria-hidden="true">
              <motion.path
                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={false}
                animate={{
                  pathLength: completed ? 1 : 0,
                  opacity: completed ? 1 : 0,
                }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.22,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </svg>
          </span>
        </span>
      </div>
      <p className="text-xs truncate">{title}</p>
    </motion.button>
  );
};

export const ProgressTrackerView: React.FC<ProgressTrackerViewProps> = ({
  profile,
  assessment,
  roadmap,
  quizHistory,
  careers,
  metrics,
  onToggleDay,
  onNavigate,
}) => {
  const [hoveredBucket, setHoveredBucket] = useState<number | null>(null);
  const [hoveredQuizIdx, setHoveredQuizIdx] = useState<number | null>(null);

  const days = roadmap?.days ?? [];

  const sprintBuckets = useMemo(() => {
    const labels = ['Days 1–5', 'Days 6–10', 'Days 11–15', 'Days 16–20', 'Days 21–25', 'Days 26–30'];
    return labels.map((label, idx) => {
      const start = idx * 5 + 1;
      const end = start + 4;
      const slice = days.filter((d) => d.day >= start && d.day <= end);
      const completed = slice.filter((d) => d.completed).length;
      const total = slice.length || 5;
      const pct = slice.length > 0 ? Math.round((completed / total) * 100) : 0;
      return { label, completed, total: slice.length || 0, pct };
    });
  }, [days]);

  const chronologicalQuizzes = useMemo(() => {
    return [...quizHistory].reverse().slice(-8);
  }, [quizHistory]);

  const handleExportJson = () => {
    const payload = {
      profile,
      assessment,
      roadmap,
      quizHistory,
      careers,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillforge-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const studyHoursCompleted = (metrics.totalStudyMinutesDone / 60).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-white">
            Learning Progress & Analytics
          </h2>
          <p className="text-xs text-slate-400">
            Real-time analytics synced exclusively with your authenticated Cloud Firestore records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export My Progress JSON</span>
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Overall Completion</p>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.overallCompletionPct}%
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {metrics.completedDays} of {metrics.totalDays} roadmap days
          </p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Study Hours Logged</p>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {studyHoursCompleted}h
          </p>
          <p className="text-xs text-slate-400">Across completed roadmap tasks</p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Average Quiz Score</p>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.totalQuizzes > 0 ? `${metrics.avgQuizScore}%` : '—'}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {metrics.totalQuizzes} technical quizzes completed
          </p>
        </div>

        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Skill Readiness</p>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {assessment ? `${assessment.overallReadinessScore}/100` : '—'}
          </p>
          <p className="text-xs text-slate-400 truncate">
            {assessment ? assessment.readinessLabel : 'No assessment yet'}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                30-Day Roadmap Completion by Sprint
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tasks completed across 5-day milestones
              </p>
            </div>
            {hoveredBucket !== null && sprintBuckets[hoveredBucket] && (
              <span className="font-mono text-xs text-blue-300 tabular-nums">
                {sprintBuckets[hoveredBucket].label}: {sprintBuckets[hoveredBucket].completed}/
                {sprintBuckets[hoveredBucket].total} ({sprintBuckets[hoveredBucket].pct}%)
              </span>
            )}
          </div>

          <div className="w-full">
            <svg viewBox="0 0 600 220" className="w-full h-52 overflow-visible" role="img" aria-label="30-day sprint completion bar chart">
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>

              {[0, 25, 50, 75, 100].map((tick) => {
                const y = 175 - (tick / 100) * 145;
                return (
                  <g key={tick}>
                    <line
                      x1="40"
                      y1={y}
                      x2="585"
                      y2={y}
                      stroke="rgba(148,163,184,0.12)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="32"
                      y={y + 4}
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {sprintBuckets.map((bucket, idx) => {
                const barWidth = 52;
                const gap = 36;
                const x = 62 + idx * (barWidth + gap);
                const maxBarHeight = 145;
                const barHeight = Math.max(4, (bucket.pct / 100) * maxBarHeight);
                const y = 175 - barHeight;
                const isHovered = hoveredBucket === idx;

                return (
                  <g
                    key={bucket.label}
                    onMouseEnter={() => setHoveredBucket(idx)}
                    onMouseLeave={() => setHoveredBucket(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={30}
                      width={barWidth}
                      height={maxBarHeight}
                      rx={6}
                      fill="#080E1E"
                      stroke="rgba(148,163,184,0.12)"
                    />
                    <rect
                      x={x}
                      y={bucket.pct === 0 ? 171 : y}
                      width={barWidth}
                      height={bucket.pct === 0 ? 4 : barHeight}
                      rx={6}
                      fill={bucket.pct === 0 ? '#1E293B' : 'url(#barGrad)'}
                      opacity={hoveredBucket === null || isHovered ? 1 : 0.65}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={(bucket.pct === 0 ? 171 : y) - 7}
                      textAnchor="middle"
                      fill="#E2E8F0"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {bucket.completed}/{bucket.total}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={198}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="11"
                    >
                      {bucket.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-6">
          <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">
              Roadmap Tier Breakdown
            </h3>
            <div className="space-y-3.5">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => {
                const stat = metrics.phaseStats[lvl];
                return (
                  <div key={lvl} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{lvl} Tier</span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {stat.completed}/{stat.total} days · {stat.pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300"
                        style={{ width: `${stat.pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Quiz Score Trend
                </h3>
                <p className="text-xs text-slate-400">Chronological performance across quizzes</p>
              </div>
              {hoveredQuizIdx !== null && chronologicalQuizzes[hoveredQuizIdx] && (
                <span className="font-mono text-xs text-blue-300 tabular-nums">
                  {chronologicalQuizzes[hoveredQuizIdx].percentage}%
                </span>
              )}
            </div>

            {chronologicalQuizzes.length > 0 ? (
              <svg viewBox="0 0 380 130" className="w-full h-32 overflow-visible" role="img" aria-label="Quiz score trend chart">
                <defs>
                  <linearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(59, 130, 246, 0.35)" />
                    <stop offset="100%" stopColor="rgba(139, 92, 246, 0.0)" />
                  </linearGradient>
                </defs>
                {[0, 50, 100].map((val) => {
                  const y = 100 - (val / 100) * 80;
                  return (
                    <g key={val}>
                      <line
                        x1="34"
                        y1={y}
                        x2="365"
                        y2={y}
                        stroke="rgba(148,163,184,0.12)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x="28"
                        y={y + 3}
                        textAnchor="end"
                        fill="#64748B"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {(() => {
                  const count = chronologicalQuizzes.length;
                  const points = chronologicalQuizzes.map((q, idx) => {
                    const x = count === 1 ? 200 : 48 + (idx / (count - 1)) * (350 - 48);
                    const y = 100 - (q.percentage / 100) * 80;
                    return { x, y, q };
                  });

                  const linePath = points
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                    .join(' ');
                  const areaPath =
                    points.length > 1
                      ? `${linePath} L ${points[points.length - 1].x} 100 L ${points[0].x} 100 Z`
                      : '';

                  return (
                    <>
                      {areaPath && <path d={areaPath} fill="url(#lineAreaGrad)" />}
                      {points.length > 1 && (
                        <path
                          d={linePath}
                          fill="none"
                          stroke="#60A5FA"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {points.map((p, idx) => (
                        <g
                          key={p.q.id}
                          onMouseEnter={() => setHoveredQuizIdx(idx)}
                          onMouseLeave={() => setHoveredQuizIdx(null)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={hoveredQuizIdx === idx ? 6 : 4.5}
                            fill="#8B5CF6"
                            stroke="#E2E8F0"
                            strokeWidth="1.5"
                          />
                          <text
                            x={p.x}
                            y={118}
                            textAnchor="middle"
                            fill="#94A3B8"
                            fontSize="10"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            Q{idx + 1}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            ) : (
              <div className="py-6 text-center space-y-2">
                <p className="text-xs text-slate-400">No quiz scores logged yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('quiz')}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300"
                >
                  Take your first quiz
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 30-Day Interactive Task Matrix */}
      <section className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              30-Day Completion Grid
            </h3>
            <p className="text-xs text-slate-400">
              Click any day cell to toggle completion status in Firestore
            </p>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {metrics.completedDays} completed ·{' '}
            {Math.max(0, metrics.totalDays - metrics.completedDays)} remaining
          </span>
        </div>

        {days.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-6 gap-2.5">
            {days.map((day) => (
              <AnimatedGridCell
                key={day.day}
                dayNumber={day.day}
                title={day.title}
                completed={day.completed}
                onToggle={() => onToggleDay(day.day)}
              />
            ))}
          </div>
        ) : (
          <div className="py-8 text-center space-y-2">
            <BarChart3 className="h-8 w-8 text-slate-500 mx-auto" />
            <p className="text-sm text-slate-400">
              Generate a 30-day roadmap to track daily completion here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600"
            >
              Go to Roadmap
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
