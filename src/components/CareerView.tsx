import React, { useState } from 'react';
import { ArrowRight, Briefcase, CheckCircle2, Circle, Loader2, Sparkles } from 'lucide-react';
import { fetchCareerRecommendations } from '../services/api';
import type { CareerRecommendation, CareerRecommendationBatch, StudentProfile } from '../types';

interface CareerViewProps {
  profile: StudentProfile;
  careers: CareerRecommendation[];
  careersGeneratedAt: string | null;
  onSaveCareers: (careers: CareerRecommendation[]) => Promise<CareerRecommendationBatch>;
  onBuildRoadmapForCareer: (roleTitle: string) => void;
}

export const CareerView: React.FC<CareerViewProps> = ({
  profile,
  careers,
  careersGeneratedAt,
  onSaveCareers,
  onBuildRoadmapForCareer,
}) => {
  const [customPreference, setCustomPreference] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGenerateCareers = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      profile.skills.length === 0 &&
      profile.programmingLanguages.length === 0 &&
      !profile.interests.trim()
    ) {
      setErrorMsg(
        'Please update your Student Profile or run Skill Assessment with your skills and interests first.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const recommendations = await fetchCareerRecommendations({
        profile,
        customPreference: customPreference.trim(),
      });
      await onSaveCareers(recommendations);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to fetch career recommendations. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const normalizedStudentSkills = [...profile.skills, ...profile.programmingLanguages].map((s) =>
    s.toLowerCase()
  );

  return (
    <div className="space-y-6">
      {/* Query Bar */}
      <form
        onSubmit={handleGenerateCareers}
        className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              AI Career Path Explorer
            </h2>
            <p className="text-xs text-slate-400">
              Analyzing {profile.branch} · Semester {profile.semester} ·{' '}
              {profile.skills.length + profile.programmingLanguages.length} skills & languages
              {careersGeneratedAt
                ? ` · Last generated ${new Date(careersGeneratedAt).toLocaleDateString()}`
                : ''}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto lg:min-w-[460px]">
            <input
              type="text"
              value={customPreference}
              onChange={(e) => setCustomPreference(e.target.value)}
              placeholder="Optional focus (e.g., AI/ML, Cybersecurity, Cloud, Mobile)..."
              className="flex-1 rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Fit...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Recommend Careers</span>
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

      {isLoading ? (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
          <Loader2 className="h-9 w-9 animate-spin text-blue-400 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            Evaluating Technology Career Paths
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Comparing your skills, programming languages, and interests against industry roles...
          </p>
        </div>
      ) : careers.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {careers.map((career, idx) => (
            <article
              key={`${career.roleTitle}-${idx}`}
              className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">
                      Entry Roles: {career.entryRoles.join(' · ')}
                    </p>
                    <h3 className="font-display text-xl font-bold text-white">
                      {career.roleTitle}
                    </h3>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-2xl font-bold text-blue-400 tabular-nums">
                      {career.matchPercentage}%
                    </span>
                    <p className="text-xs text-slate-400">Profile Fit</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm text-slate-300 leading-relaxed">{career.fitRationale}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    <span className="text-slate-200 font-medium">Day-to-day: </span>
                    {career.dayToDay}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-300">Required Skills Breakdown</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    {career.requiredSkills.map((reqSkill) => {
                      const isMissing =
                        career.missingSkills.some(
                          (m) => m.toLowerCase() === reqSkill.toLowerCase()
                        ) &&
                        !normalizedStudentSkills.some((s) =>
                          s.includes(reqSkill.toLowerCase())
                        );
                      return (
                        <div key={reqSkill} className="flex items-center gap-2 py-1">
                          {isMissing ? (
                            <Circle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          )}
                          <span className={isMissing ? 'text-slate-300' : 'text-white font-medium'}>
                            {reqSkill}
                          </span>
                          <span className="text-slate-500 ml-auto">
                            {isMissing ? 'Build' : 'Have'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <p className="text-xs font-semibold text-slate-300">Recommended Learning Path</p>
                  <ol className="space-y-2">
                    {career.learningPath.map((step) => (
                      <li
                        key={step.step}
                        className="flex items-baseline justify-between gap-3 text-xs"
                      >
                        <span className="text-slate-300">
                          <span className="font-mono text-blue-400 mr-2 tabular-nums">
                            0{step.step}.
                          </span>
                          {step.milestone}
                        </span>
                        <span className="font-mono text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                          {step.duration}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => onBuildRoadmapForCareer(career.roleTitle)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-all whitespace-nowrap"
                >
                  <span>Build 30-Day Roadmap for This Role</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
          <Briefcase className="h-10 w-10 text-slate-500 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            No Career Recommendations Generated Yet
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Add your skills in your profile or Skill Assessment, then click Recommend Careers to analyze suitable technology roles.
          </p>
        </div>
      )}
    </div>
  );
};
