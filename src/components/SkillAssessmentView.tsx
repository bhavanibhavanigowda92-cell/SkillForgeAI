import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lightbulb,
  Loader2,
  Plus,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  COMMON_TECH_SKILLS,
  ENGINEERING_BRANCHES,
  PROGRAMMING_LANGUAGES,
} from '../data/constants';
import { runSkillAssessment } from '../services/api';
import type {
  KnowledgeLevel,
  ModuleId,
  SkillAssessmentResult,
  StudentProfile,
} from '../types';

interface SkillAssessmentViewProps {
  profile: StudentProfile;
  assessment: SkillAssessmentResult | null;
  onUpdateProfile: (updates: {
    name: string;
    college: string;
    branch: string;
    semester: number;
    usn?: string;
    skills: string[];
    programmingLanguages: string[];
    interests: string;
    careerGoal: string;
    knowledgeLevel: KnowledgeLevel;
  }) => Promise<void>;
  onSaveAssessment: (
    result: Omit<SkillAssessmentResult, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
  ) => Promise<SkillAssessmentResult>;
  onNavigate: (module: ModuleId) => void;
}

export const SkillAssessmentView: React.FC<SkillAssessmentViewProps> = ({
  profile,
  assessment,
  onUpdateProfile,
  onSaveAssessment,
  onNavigate,
}) => {
  const [branch, setBranch] = useState(profile.branch);
  const [semester, setSemester] = useState(profile.semester);
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>(profile.knowledgeLevel);
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [languages, setLanguages] = useState<string[]>(profile.programmingLanguages);
  const [customSkill, setCustomSkill] = useState('');
  const [customLang, setCustomLang] = useState('');
  const [interests, setInterests] = useState(profile.interests);
  const [careerGoal, setCareerGoal] = useState(profile.careerGoal);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    val: string
  ) => {
    setter((prev) => (prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]));
  };

  const addCustom = (
    input: string,
    clear: () => void,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (!list.includes(trimmed)) {
      setter((prev) => [...prev, trimmed]);
    }
    clear();
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!branch) {
      setErrorMsg('Please select your engineering branch.');
      return;
    }
    if (skills.length === 0 && languages.length === 0) {
      setErrorMsg('Select or add at least one technical skill or programming language.');
      return;
    }
    if (interests.trim().length < 5) {
      setErrorMsg('Please describe your interests (at least 5 characters).');
      return;
    }
    if (careerGoal.trim().length < 3) {
      setErrorMsg('Please specify your target career goal.');
      return;
    }

    setIsLoading(true);
    try {
      await onUpdateProfile({
        name: profile.name,
        college: profile.college,
        branch,
        semester,
        usn: profile.usn,
        skills,
        programmingLanguages: languages,
        interests: interests.trim(),
        careerGoal: careerGoal.trim(),
        knowledgeLevel,
      });

      const result = await runSkillAssessment({
        branch,
        semester,
        skills,
        programmingLanguages: languages,
        interests: interests.trim(),
        careerGoal: careerGoal.trim(),
        knowledgeLevel,
      });
      await onSaveAssessment(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to run skill assessment right now. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const priorityIndicator = (priority: 'High' | 'Medium' | 'Low') => {
    if (priority === 'High') {
      return { label: 'High Priority Gap', textClass: 'text-rose-400', icon: ShieldAlert };
    }
    if (priority === 'Medium') {
      return { label: 'Medium Priority Gap', textClass: 'text-amber-400', icon: AlertTriangle };
    }
    return { label: 'Low Priority Gap', textClass: 'text-blue-400', icon: TrendingUp };
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="xl:col-span-5 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5"
        >
          <div className="border-b border-slate-800 pb-4">
            <h2 className="font-display text-lg font-semibold text-white">
              AI Skill Diagnostic
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Enter your real skills, programming languages, knowledge level, interests, and career goals for Gemini evaluation.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="assess-branch" className="block text-xs font-medium text-slate-300 mb-1.5">
                Engineering Branch
              </label>
              <select
                id="assess-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {ENGINEERING_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assess-sem" className="block text-xs font-medium text-slate-300 mb-1.5">
                Semester
              </label>
              <select
                id="assess-sem"
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300 mb-1.5">
              Current Knowledge Level
            </span>
            <div className="grid grid-cols-3 p-1 rounded-lg bg-[#080E1E] border border-slate-700">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setKnowledgeLevel(lvl)}
                  className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                    knowledgeLevel === lvl
                      ? 'bg-blue-600/30 text-white border border-blue-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="assess-goal" className="block text-xs font-medium text-slate-300 mb-1.5">
              Target Career Goal
            </label>
            <input
              id="assess-goal"
              type="text"
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              placeholder="e.g., Full-Stack Developer, AI/ML Engineer, Cloud Engineer"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="assess-interests" className="block text-xs font-medium text-slate-300 mb-1.5">
              Interests & Focus Areas
            </label>
            <textarea
              id="assess-interests"
              rows={2}
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="Describe topics, technologies, or projects you are interested in..."
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Programming Languages */}
          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">
              Programming Languages ({languages.length} selected)
            </span>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...PROGRAMMING_LANGUAGES, ...languages])).map((lang) => {
                const selected = languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleItem(setLanguages, lang)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-violet-600/25 text-violet-200 border border-violet-500/50'
                        : 'bg-[#080E1E] text-slate-400 border border-slate-800 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customLang}
                onChange={(e) => setCustomLang(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustom(customLang, () => setCustomLang(''), languages, setLanguages);
                  }
                }}
                placeholder="Add language..."
                className="flex-1 rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addCustom(customLang, () => setCustomLang(''), languages, setLanguages)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* Technical Skills */}
          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">
              Technical Skills ({skills.length} selected)
            </span>
            <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto pr-1">
              {Array.from(new Set([...COMMON_TECH_SKILLS, ...skills])).map((skill) => {
                const selected = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleItem(setSkills, skill)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-blue-600/25 text-blue-200 border border-blue-500/50'
                        : 'bg-[#080E1E] text-slate-400 border border-slate-800 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustom(customSkill, () => setCustomSkill(''), skills, setSkills);
                  }
                }}
                placeholder="Add technical skill..."
                className="flex-1 rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addCustom(customSkill, () => setCustomSkill(''), skills, setSkills)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing with Gemini AI...</span>
              </>
            ) : (
              <>
                <Compass className="h-4 w-4" />
                <span>Run Skill Assessment</span>
              </>
            )}
          </button>
        </form>

        {/* Results Panel */}
        <div className="xl:col-span-7 space-y-6">
          {isLoading ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-10 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">
                Evaluating Your Engineering Profile
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Analyzing strengths, weaknesses, missing skills, and recommended technologies for {careerGoal}...
              </p>
            </div>
          ) : assessment ? (
            <>
              {/* Executive Summary & Competencies */}
              <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs text-slate-400">
                      Readiness Evaluation · {assessment.readinessLabel}
                    </p>
                    <h3 className="font-display text-xl font-bold text-white mt-0.5">
                      Skill Gap Analysis Report
                    </h3>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-white tabular-nums">
                      {assessment.overallReadinessScore}
                    </span>
                    <span className="font-mono text-sm text-slate-400">/100</span>
                  </div>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">
                  {assessment.executiveSummary}
                </p>

                <div className="space-y-3 pt-2">
                  <h4 className="text-sm font-semibold text-white">Competency Benchmarks</h4>
                  {assessment.skillProficiencies.map((prof) => (
                    <div key={prof.domain} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-medium">{prof.domain}</span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {prof.currentScore}% / {prof.targetScore}% target
                        </span>
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-violet-500 rounded-full"
                          style={{ width: `${Math.min(100, prof.currentScore)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800">
                  <span className="text-xs text-slate-500 tabular-nums">
                    Saved {assessment.createdAtIso ? new Date(assessment.createdAtIso).toLocaleDateString() : 'just now'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('roadmap')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 whitespace-nowrap"
                  >
                    <span>Generate 30-Day Roadmap</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Strengths & Weaknesses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <h4 className="font-display text-base font-semibold text-white">
                      Strength Analysis
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {assessment.strengths.map((item, idx) => (
                      <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-white">{item.skill}</span>
                          <span className="text-xs text-emerald-400 font-medium whitespace-nowrap">
                            {item.level}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">{item.evidence}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    <h4 className="font-display text-base font-semibold text-white">
                      Weakness Analysis
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {assessment.weaknesses.map((w, idx) => (
                      <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <p className="text-sm font-medium text-white">{w.area}</p>
                        <p className="text-xs text-amber-300/90">{w.impact}</p>
                        <p className="text-xs text-slate-400 leading-relaxed">{w.recommendation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Missing Skills & Recommended Technologies */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
                  <h4 className="font-display text-base font-semibold text-white border-b border-slate-800 pb-3">
                    Missing Skills to Build
                  </h4>
                  <div className="divide-y divide-slate-800/80">
                    {assessment.skillGaps.map((gap, idx) => {
                      const indicator = priorityIndicator(gap.priority);
                      const PriorityIcon = indicator.icon;
                      return (
                        <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-white">{gap.skill}</span>
                            <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                              ~{gap.estimatedHours}h
                            </span>
                          </div>
                          <div className={`inline-flex items-center gap-1.5 text-xs ${indicator.textClass}`}>
                            <PriorityIcon className="h-3.5 w-3.5" />
                            <span>{indicator.label}</span>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">{gap.reason}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
                  <div className="space-y-2">
                    <h4 className="font-display text-base font-semibold text-white border-b border-slate-800 pb-3">
                      Recommended Technologies
                    </h4>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {assessment.recommendedTechnologies.join(' · ')}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-blue-400" />
                      <h4 className="font-display text-sm font-semibold text-white">
                        Personalized Improvement Suggestions
                      </h4>
                    </div>
                    <ul className="space-y-2 text-xs text-slate-300 list-disc list-inside">
                      {assessment.improvementSuggestions.map((item, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-10 text-center space-y-3">
              <Compass className="h-10 w-10 text-slate-500 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">
                No Skill Assessment Saved Yet
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Fill out your technical skills, programming languages, knowledge level, interests, and career goal on the left to generate a live Gemini AI assessment.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
