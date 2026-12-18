import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  FolderKanban,
  Layers,
  Loader2,
  Sparkles,
  Target,
} from 'lucide-react';
import { generateProjectIdeas } from '../services/api';
import type { ProjectIdeaBatch, ProjectType, StudentProfile } from '../types';

interface ProjectIdeaViewProps {
  profile: StudentProfile;
  batches: ProjectIdeaBatch[];
  onSaveBatch: (
    batch: Omit<ProjectIdeaBatch, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
  ) => Promise<ProjectIdeaBatch>;
}

const DOMAIN_OPTIONS = [
  'Full-Stack Web & Cloud',
  'Artificial Intelligence & Machine Learning',
  'Cybersecurity & Networks',
  'Data Science & Analytics',
  'Mobile App Development',
  'Embedded Systems & IoT',
  'Blockchain & FinTech',
  'EdTech & Smart Campus',
];

export const ProjectIdeaView: React.FC<ProjectIdeaViewProps> = ({
  profile,
  batches,
  onSaveBatch,
}) => {
  const [projectType, setProjectType] = useState<ProjectType>('Mini-Project');
  const [domain, setDomain] = useState(DOMAIN_OPTIONS[0]);
  const [teamSize, setTeamSize] = useState(2);
  const [activeBatch, setActiveBatch] = useState<ProjectIdeaBatch | null>(batches[0] ?? null);
  const [expandedIndex, setExpandedIndex] = useState<number>(0);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const batch = await generateProjectIdeas({
        profile,
        projectType,
        domain: domain.trim() || DOMAIN_OPTIONS[0],
        teamSize,
      });
      const saved = await onSaveBatch(batch);
      setActiveBatch(saved);
      setExpandedIndex(0);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to generate project ideas right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <form
        onSubmit={handleGenerate}
        className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5"
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-white">
            AI Project Idea Generator
          </h2>
          <p className="text-xs text-slate-400">
            Generate practical engineering mini-projects and major-projects complete with objectives, tech stack, database schema, and architecture tailored to {profile.branch}.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-3">
            <label htmlFor="proj-type" className="block text-xs text-slate-400 mb-1">
              Project Scope
            </label>
            <select
              id="proj-type"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as ProjectType)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="Mini-Project">Mini-Project (4–6 weeks)</option>
              <option value="Major-Project">Major-Project (Capstone)</option>
            </select>
          </div>

          <div className="sm:col-span-5">
            <label htmlFor="proj-domain" className="block text-xs text-slate-400 mb-1">
              Preferred Domain
            </label>
            <select
              id="proj-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {DOMAIN_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="proj-team" className="block text-xs text-slate-400 mb-1">
              Team Size
            </label>
            <select
              id="proj-team"
              value={teamSize}
              onChange={(e) => setTeamSize(Number(e.target.value))}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'student' : 'students'}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating</span>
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

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {errorMsg}
          </div>
        )}
      </form>

      {/* Saved Batch Switcher */}
      {batches.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Saved batches:</span>
          {batches.slice(0, 6).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setActiveBatch(b);
                setExpandedIndex(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                activeBatch?.id === b.id
                  ? 'bg-blue-600/25 text-white border border-blue-500/40'
                  : 'bg-[#0D152B] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {b.projectType} · {b.domain.split('&')[0].trim()}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto" />
          <p className="text-sm font-medium text-white">
            Architecting 3 {projectType} Blueprints
          </p>
          <p className="text-xs text-slate-400">
            Designing system architecture, database schemas, objectives, and implementation milestones...
          </p>
        </div>
      ) : activeBatch && activeBatch.ideas.length > 0 ? (
        <div className="space-y-4">
          {activeBatch.ideas.map((idea, idx) => {
            const isOpen = expandedIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-xl bg-[#0D152B] border border-slate-800/90 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedIndex(isOpen ? -1 : idx)}
                  className="w-full p-6 text-left flex items-start justify-between gap-4 hover:bg-slate-900/30 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-blue-400">
                        Idea 0{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{idea.projectType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-400 font-medium">{idea.difficulty}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{idea.title}</h3>
                    <p className="text-sm text-slate-300">{idea.tagline}</p>
                  </div>
                  <span className="text-slate-400 shrink-0 mt-1">
                    {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-2 border-t border-slate-800/80 space-y-6">
                    {/* Tech Stack */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-400">
                        Recommended Technologies
                      </p>
                      <p className="text-sm text-blue-300 font-medium">
                        {idea.technologies.join(' · ')}
                      </p>
                    </div>

                    {/* Objectives & Architecture */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                          <Target className="h-4 w-4 text-blue-400" />
                          <span>Project Objectives</span>
                        </div>
                        <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                          {idea.objectives.map((obj, oIdx) => (
                            <li key={oIdx}>{obj}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                          <Layers className="h-4 w-4 text-violet-400" />
                          <span>System Architecture</span>
                        </div>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {idea.architectureOverview}
                        </p>
                      </div>
                    </div>

                    {/* Database Design */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        <Database className="h-4 w-4 text-emerald-400" />
                        <span>Suggested Database Design</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {idea.databaseDesign.map((tbl, tIdx) => (
                          <div
                            key={tIdx}
                            className="rounded-lg bg-[#080E1E] border border-slate-800 p-4 space-y-2"
                          >
                            <p className="font-mono text-xs font-semibold text-emerald-300">
                              {tbl.tableName}
                            </p>
                            <p className="text-xs text-slate-400">{tbl.purpose}</p>
                            <p className="font-mono text-[11px] text-slate-300 leading-relaxed">
                              {tbl.fields.join(', ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Implementation Steps */}
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-slate-300">Implementation Roadmap</p>
                      <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#080E1E]">
                        {idea.implementationSteps.map((step) => (
                          <div
                            key={step.step}
                            className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium text-white">
                                <span className="font-mono text-xs text-blue-400 mr-2">
                                  {String(step.step).padStart(2, '0')}
                                </span>
                                {step.title}
                              </p>
                              <p className="text-xs text-slate-400">{step.description}</p>
                            </div>
                            <span className="font-mono text-xs text-slate-400 whitespace-nowrap shrink-0">
                              {step.duration}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {idea.evaluationMetrics.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-slate-400">
                          Evaluation & Demo Metrics
                        </p>
                        <p className="text-xs text-slate-300">
                          {idea.evaluationMetrics.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
          <FolderKanban className="h-10 w-10 text-slate-500 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            No Project Blueprints Yet
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Choose Mini-Project or Major-Project, pick a domain above, and click Generate to create tailored engineering blueprints saved to your account.
          </p>
        </div>
      )}
    </div>
  );
};
