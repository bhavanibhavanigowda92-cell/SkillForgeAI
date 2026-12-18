import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Map,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  generateLearningRoadmapStream,
  type GeneratedRoadmapPayload,
} from '../services/api';
import { AnimatedTaskCheck } from './AnimatedTaskCheck';
import type {
  RoadmapDay,
  RoadmapLevel,
  RoadmapPlan,
  SkillAssessmentResult,
  StudentProfile,
} from '../types';

interface RoadmapViewProps {
  profile: StudentProfile;
  assessment: SkillAssessmentResult | null;
  roadmap: RoadmapPlan | null;
  pendingCareerRole?: string | null;
  onClearPendingCareerRole?: () => void;
  onSaveRoadmap: (
    roadmap: Omit<
      RoadmapPlan,
      'id' | 'uid' | 'completedCount' | 'createdAt' | 'updatedAt' | 'createdAtIso'
    >
  ) => Promise<RoadmapPlan>;
  onToggleDay: (dayNumber: number) => Promise<void>;
  onUpdateNote: (dayNumber: number, note: string) => Promise<void>;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  profile,
  assessment,
  roadmap,
  pendingCareerRole,
  onClearPendingCareerRole,
  onSaveRoadmap,
  onToggleDay,
  onUpdateNote,
}) => {
  const [targetRole, setTargetRole] = useState(
    pendingCareerRole || profile.careerGoal || 'Software Development Engineer'
  );
  const [dailyHours, setDailyHours] = useState(roadmap?.dailyHours || 2);
  const [levelFilter, setLevelFilter] = useState<'All' | RoadmapLevel>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDay, setExpandedDay] = useState<number | null>(1);
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});
  const [burstCounters, setBurstCounters] = useState<Record<number, number>>({});

  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingRoadmap, setStreamingRoadmap] = useState<GeneratedRoadmapPayload | null>(null);
  const [tierProgress, setTierProgress] = useState<Record<RoadmapLevel, 'pending' | 'done'>>({
    Beginner: 'pending',
    Intermediate: 'pending',
    Advanced: 'pending',
  });
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (pendingCareerRole) {
      setTargetRole(pendingCareerRole);
    }
  }, [pendingCareerRole]);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');

    const cleanRole = targetRole.trim();
    if (cleanRole.length < 3) {
      setErrorMsg('Please enter a target role or learning track (at least 3 characters).');
      return;
    }

    setIsGenerating(true);
    setTierProgress({
      Beginner: 'pending',
      Intermediate: 'pending',
      Advanced: 'pending',
    });
    setStreamingRoadmap({
      roadmapTitle: `30-Day ${cleanRole} Roadmap`,
      overview: 'Assembling Beginner, Intermediate, and Advanced phases in parallel...',
      targetRole: cleanRole,
      dailyHours,
      days: [],
    });
    setExpandedDay(1);
    setLevelFilter('All');
    setStatusFilter('All');
    setDraftNotes({});

    try {
      const gaps = assessment?.skillGaps.map((g) => g.skill) ?? [];
      const newPlan = await generateLearningRoadmapStream({
        profile,
        dailyHours,
        targetRoleOverride: cleanRole,
        focusGaps: gaps,
        onChunk: (chunk) => {
          setTierProgress((prev) => ({
            ...prev,
            [chunk.tier]: 'done',
          }));
          setStreamingRoadmap((prev) => {
            const existingDays = prev?.days ?? [];
            const dayMap: Record<number, RoadmapDay> = {};
            for (const d of existingDays) {
              dayMap[d.day] = d;
            }
            for (const d of chunk.days) {
              dayMap[d.day] = d;
            }
            const mergedDays = Object.values(dayMap).sort((a, b) => a.day - b.day);
            return {
              roadmapTitle: chunk.roadmapTitle || prev?.roadmapTitle || `30-Day ${cleanRole} Roadmap`,
              overview:
                chunk.overview ||
                prev?.overview ||
                `A structured 30-day engineering plan tailored for ${cleanRole}.`,
              targetRole: cleanRole,
              dailyHours,
              days: mergedDays,
            };
          });
        },
      });
      await onSaveRoadmap(newPlan);
      setStreamingRoadmap(null);
      if (onClearPendingCareerRole) onClearPendingCareerRole();
    } catch (err) {
      setStreamingRoadmap(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to generate 30-day roadmap. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleDay = (dayNumber: number, wasCompleted: boolean) => {
    if (isGenerating) return;
    if (!wasCompleted) {
      setBurstCounters((prev) => ({
        ...prev,
        [dayNumber]: (prev[dayNumber] || 0) + 1,
      }));
    }
    void onToggleDay(dayNumber);
  };

  const activeRoadmap = isGenerating && streamingRoadmap ? streamingRoadmap : roadmap;

  const filteredDays = useMemo(() => {
    if (!activeRoadmap) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeRoadmap.days.filter((day) => {
      if (levelFilter !== 'All' && day.level !== levelFilter) return false;
      if (statusFilter === 'Pending' && day.completed) return false;
      if (statusFilter === 'Completed' && !day.completed) return false;
      if (q) {
        const hay = `${day.title} ${day.topic} ${day.learningObjective} ${day.activity} ${day.technologies.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeRoadmap, levelFilter, statusFilter, searchQuery]);

  const completedCount = activeRoadmap ? activeRoadmap.days.filter((d) => d.completed).length : 0;
  const totalCount = activeRoadmap?.days.length ?? 0;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Generator Control Bar */}
      <form
        onSubmit={handleGenerate}
        className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              Personalized 30-Day Learning Roadmap
            </h2>
            <p className="text-xs text-slate-400">
              Each day includes a clear topic, learning objective, practical activity, estimated time, and completion status saved in Firestore.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 w-full lg:w-auto lg:min-w-[540px]">
            <div className="sm:col-span-6">
              <label htmlFor="roadmap-role" className="block text-xs text-slate-400 mb-1">
                Target Role / Focus
              </label>
              <input
                id="roadmap-role"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Full-Stack Developer"
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="roadmap-hours" className="block text-xs text-slate-400 mb-1">
                Study / Day
              </label>
              <select
                id="roadmap-hours"
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {[1, 2, 3, 4].map((h) => (
                  <option key={h} value={h}>
                    {h} {h === 1 ? 'hr' : 'hrs'} / day
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={isGenerating}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Building...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {errorMsg}
          </div>
        )}
      </form>

      {/* Live 3-Tier Streaming Progress Banner */}
      {isGenerating && (
        <div className="rounded-xl bg-[#0D152B] border border-blue-500/35 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400 shrink-0" />
              <p className="text-sm font-semibold text-white">
                Streaming 30-Day Curriculum in 3 Parallel Phases
              </p>
            </div>
            <span className="font-mono text-xs text-blue-300 tabular-nums">
              {streamingRoadmap?.days.length ?? 0} / 30 days ready
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                { tier: 'Beginner', range: 'Days 1–10' },
                { tier: 'Intermediate', range: 'Days 11–20' },
                { tier: 'Advanced', range: 'Days 21–30' },
              ] as const
            ).map((item) => {
              const isDone = tierProgress[item.tier] === 'done';
              return (
                <div
                  key={item.tier}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 transition-colors duration-300 ${
                    isDone
                      ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-100'
                      : 'bg-[#080E1E] border-slate-800 text-slate-300'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold">{item.tier}</p>
                    <p className="font-mono text-[11px] text-slate-400 tabular-nums">{item.range}</p>
                  </div>
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Loader2 className="h-4 w-4 animate-spin text-blue-400 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeRoadmap && activeRoadmap.days.length > 0 ? (
        <>
          {/* Roadmap Summary & Filters */}
          <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-white">
                  {activeRoadmap.roadmapTitle}
                </h3>
                <p className="text-sm text-slate-400 max-w-3xl">{activeRoadmap.overview}</p>
              </div>
              <div className="text-left md:text-right shrink-0">
                <p className="font-mono text-2xl font-bold text-white tabular-nums">
                  {completedCount} / {totalCount}
                  <span className="text-sm font-normal text-slate-400 ml-2">({progressPct}%)</span>
                </p>
                <p className="text-xs text-slate-400">Days completed</p>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-1 rounded-lg bg-[#080E1E] border border-slate-800">
                  {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevelFilter(lvl)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        levelFilter === lvl
                          ? 'bg-blue-600/25 text-white border border-blue-500/40'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {lvl === 'All'
                        ? 'All 30 Days'
                        : lvl === 'Beginner'
                        ? 'Beginner (1–10)'
                        : lvl === 'Intermediate'
                        ? 'Intermediate (11–20)'
                        : 'Advanced (21–30)'}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center p-1 rounded-lg bg-[#080E1E] border border-slate-800">
                  {(['All', 'Pending', 'Completed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        statusFilter === st
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full lg:w-64">
                <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by topic or tech..."
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-800 pl-9 pr-3 py-1.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Days List */}
          {filteredDays.length > 0 ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 divide-y divide-slate-800/80">
              {filteredDays.map((day) => {
                const isExpanded = expandedDay === day.day;
                const levelTextColor =
                  day.level === 'Beginner'
                    ? 'text-emerald-400'
                    : day.level === 'Intermediate'
                    ? 'text-blue-400'
                    : 'text-violet-400';
                const currentNote = draftNotes[day.day] ?? day.notes ?? '';

                return (
                  <div
                    key={day.day}
                    className={`p-5 transition-colors duration-300 ${
                      day.completed
                        ? 'bg-emerald-950/15 hover:bg-emerald-950/25'
                        : 'hover:bg-slate-900/30'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="mt-0.5 shrink-0">
                        <AnimatedTaskCheck
                          completed={day.completed}
                          onToggle={() => handleToggleDay(day.day, day.completed)}
                          ariaLabel={
                            day.completed
                              ? `Mark Day ${day.day} incomplete`
                              : `Mark Day ${day.day} complete`
                          }
                          externalBurstTrigger={burstCounters[day.day] || 0}
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedDay(isExpanded ? null : day.day)}
                            className="text-left group focus:outline-none"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-0.5">
                              <span className="font-mono font-semibold text-slate-300 tabular-nums">
                                Day {String(day.day).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={`font-medium ${levelTextColor}`}>{day.level}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {day.estimatedMinutes} min
                              </span>
                              {day.topic && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{day.topic}</span>
                                </>
                              )}
                            </div>
                            <h4
                              className={`font-display text-base font-semibold group-hover:text-blue-300 transition-colors duration-200 ${
                                day.completed ? 'line-through text-slate-500' : 'text-white'
                              }`}
                            >
                              {day.title}
                            </h4>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExpandedDay(isExpanded ? null : day.day)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-800 whitespace-nowrap"
                            >
                              {isExpanded ? 'Hide Details' : 'Details & Notes'}
                            </button>
                            <button
                              type="button"
                              disabled={isGenerating}
                              onClick={() => handleToggleDay(day.day, day.completed)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 active:scale-95 disabled:opacity-50 whitespace-nowrap ${
                                day.completed
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-blue-600/20 text-blue-200 border border-blue-500/40 hover:bg-blue-600/30'
                              }`}
                            >
                              {day.completed ? 'Completed' : 'Mark Completed'}
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-slate-400">
                          <span className="text-slate-300 font-medium">Objective: </span>
                          {day.learningObjective}
                        </p>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          <span className="text-slate-200 font-medium">Practical Activity: </span>
                          {day.activity}
                        </p>

                        {isExpanded && (
                          <div className="pt-3 mt-3 border-t border-slate-800/80 space-y-4">
                            {day.resources.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-xs font-semibold text-slate-400">
                                  Recommended Learning Resources
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {day.resources.map((res, rIdx) => {
                                    const searchHref = `https://www.google.com/search?q=${encodeURIComponent(
                                      res.query || res.title
                                    )}`;
                                    return (
                                      <a
                                        key={rIdx}
                                        href={searchHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-between gap-3 rounded-lg bg-[#080E1E] border border-slate-800 hover:border-blue-500/40 px-3.5 py-2.5 transition-colors"
                                      >
                                        <div className="min-w-0">
                                          <p className="text-xs font-medium text-white truncate">
                                            {res.title}
                                          </p>
                                          <p className="text-xs text-slate-400">{res.type}</p>
                                        </div>
                                        <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                      </a>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div className="space-y-2">
                              <label
                                htmlFor={`note-day-${day.day}`}
                                className="block text-xs font-semibold text-slate-400"
                              >
                                Study Notes (Saved to Firestore on Save)
                              </label>
                              <textarea
                                id={`note-day-${day.day}`}
                                rows={2}
                                value={currentNote}
                                disabled={isGenerating}
                                onChange={(e) =>
                                  setDraftNotes((prev) => ({
                                    ...prev,
                                    [day.day]: e.target.value,
                                  }))
                                }
                                onBlur={() => {
                                  if (!isGenerating && currentNote !== (day.notes ?? '')) {
                                    onUpdateNote(day.day, currentNote);
                                  }
                                }}
                                placeholder="Log key takeaways or progress for this day..."
                                className="w-full rounded-lg bg-[#080E1E] border border-slate-800 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-8 text-center space-y-2">
              <p className="text-sm font-medium text-white">No days match your current filter</p>
              <button
                type="button"
                onClick={() => {
                  setLevelFilter('All');
                  setStatusFilter('All');
                  setSearchQuery('');
                }}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Reset filters
              </button>
            </div>
          )}
        </>
      ) : isGenerating ? null : (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
          <Map className="h-10 w-10 text-slate-500 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            No Active 30-Day Roadmap
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Enter your target career role above and click Generate to create your first personalized 30-day roadmap with Gemini AI.
          </p>
        </div>
      )}
    </div>
  );
};
