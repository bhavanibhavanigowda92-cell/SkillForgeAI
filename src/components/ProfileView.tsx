import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, LogOut, MailWarning, Plus, RefreshCw, Save } from 'lucide-react';
import {
  COMMON_TECH_SKILLS,
  ENGINEERING_BRANCHES,
  PROGRAMMING_LANGUAGES,
} from '../data/constants';
import type { KnowledgeLevel, StudentProfile } from '../types';

interface ProfileViewProps {
  profile: StudentProfile;
  emailVerified: boolean;
  onSaveProfile: (updates: {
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
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  emailVerified,
  onSaveProfile,
  onResendVerification,
  onRefreshVerification,
  onLogout,
}) => {
  const [name, setName] = useState(profile.name);
  const [college, setCollege] = useState(profile.college);
  const [branch, setBranch] = useState(profile.branch);
  const [semester, setSemester] = useState(profile.semester);
  const [usn, setUsn] = useState(profile.usn || '');
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [languages, setLanguages] = useState<string[]>(profile.programmingLanguages);
  const [interests, setInterests] = useState(profile.interests);
  const [careerGoal, setCareerGoal] = useState(profile.careerGoal);
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>(profile.knowledgeLevel);

  const [customSkill, setCustomSkill] = useState('');
  const [customLang, setCustomLang] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [verifyMsg, setVerifyMsg] = useState('');

  useEffect(() => {
    setName(profile.name);
    setCollege(profile.college);
    setBranch(profile.branch);
    setSemester(profile.semester);
    setUsn(profile.usn || '');
    setSkills(profile.skills);
    setLanguages(profile.programmingLanguages);
    setInterests(profile.interests);
    setCareerGoal(profile.careerGoal);
    setKnowledgeLevel(profile.knowledgeLevel);
  }, [profile]);

  const toggleItem = (list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setter((prev) => (prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]));
  };

  const addCustom = (
    input: string,
    clearInput: () => void,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (!list.includes(trimmed)) {
      setter((prev) => [...prev, trimmed]);
    }
    clearInput();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (college.trim().length < 2) {
      setErrorMsg('Please enter your college name.');
      return;
    }

    setIsSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        college: college.trim(),
        branch,
        semester,
        usn: usn.trim(),
        skills,
        programmingLanguages: languages,
        interests: interests.trim(),
        careerGoal: careerGoal.trim(),
        knowledgeLevel,
      });
      setSavedMsg('Student profile updated and saved to Firestore.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Account Identity & Verification Status */}
      <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Student Account · {profile.email}
          </p>
          <h2 className="font-display text-xl font-bold text-white">{profile.name}</h2>
          <div className="flex items-center gap-2 text-xs pt-0.5">
            {emailVerified ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Email Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
                <MailWarning className="h-3.5 w-3.5" />
                Email Pending Verification
              </span>
            )}
            {verifyMsg && <span className="text-slate-300">· {verifyMsg}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!emailVerified && (
            <>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await onResendVerification();
                    setVerifyMsg('Verification link sent.');
                  } catch (err) {
                    setVerifyMsg(err instanceof Error ? err.message : 'Send failed.');
                  }
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-amber-500/20 text-amber-100 border border-amber-500/40 hover:bg-amber-500/30"
              >
                Resend Verification
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onRefreshVerification();
                  setVerifyMsg(ok ? 'Verified!' : 'Still unverified.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-rose-200 bg-rose-950/40 border border-rose-500/30 hover:bg-rose-950/70"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Editable Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5"
      >
        <h3 className="font-display text-lg font-semibold text-white border-b border-slate-800 pb-3">
          Academic & Technical Details
        </h3>

        {errorMsg && (
          <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        {savedMsg && (
          <div role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
            {savedMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sp-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="sp-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sp-college" className="block text-xs font-medium text-slate-300 mb-1.5">
              College Name
            </label>
            <input
              id="sp-college"
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="sp-branch" className="block text-xs font-medium text-slate-300 mb-1.5">
              Engineering Branch
            </label>
            <select
              id="sp-branch"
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
            <label htmlFor="sp-sem" className="block text-xs font-medium text-slate-300 mb-1.5">
              Current Semester
            </label>
            <select
              id="sp-sem"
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

          <div>
            <label htmlFor="sp-usn" className="block text-xs font-medium text-slate-300 mb-1.5">
              Student USN (Optional)
            </label>
            <input
              id="sp-usn"
              type="text"
              value={usn}
              onChange={(e) => setUsn(e.target.value)}
              placeholder="Optional ID"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sp-goal" className="block text-xs font-medium text-slate-300 mb-1.5">
              Career Goal
            </label>
            <input
              id="sp-goal"
              type="text"
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              placeholder="e.g., Full-Stack Developer, AI/ML Engineer"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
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
        </div>

        <div>
          <label htmlFor="sp-interests" className="block text-xs font-medium text-slate-300 mb-1.5">
            Technical Interests
          </label>
          <textarea
            id="sp-interests"
            rows={2}
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            placeholder="Describe engineering domains or projects you want to explore..."
            className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Programming Languages */}
        <div>
          <p className="text-xs font-medium text-slate-300 mb-2">
            Programming Languages ({languages.length} selected)
          </p>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set([...PROGRAMMING_LANGUAGES, ...languages])).map((lang) => {
              const selected = languages.includes(lang);
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleItem(languages, setLanguages, lang)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-violet-600/25 text-violet-200 border border-violet-500/50'
                      : 'bg-[#080E1E] text-slate-400 border border-slate-800 hover:border-slate-600'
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
              placeholder="Add another programming language..."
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
          <p className="text-xs font-medium text-slate-300 mb-2">
            Technical Skills ({skills.length} selected)
          </p>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set([...COMMON_TECH_SKILLS, ...skills])).map((skill) => {
              const selected = skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleItem(skills, setSkills, skill)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-blue-600/25 text-blue-200 border border-blue-500/50'
                      : 'bg-[#080E1E] text-slate-400 border border-slate-800 hover:border-slate-600'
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
              placeholder="Add another technical skill..."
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

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Student Profile</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
