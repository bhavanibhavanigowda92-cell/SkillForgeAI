import React, { useState } from 'react';
import {
  BookOpenCheck,
  Check,
  Copy,
  History,
  Languages,
  Loader2,
  Mic,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  evaluateEnglishPractice,
  fetchDailyEnglishChallenge,
  type DailyEnglishChallenge,
} from '../services/api';
import type { EnglishCoachMode, EnglishCoachSession, StudentProfile } from '../types';

interface EnglishCoachViewProps {
  profile: StudentProfile;
  sessions: EnglishCoachSession[];
  onSaveSession: (
    session: Omit<EnglishCoachSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
  ) => Promise<EnglishCoachSession>;
}

const INTERVIEW_COMMUNICATION_PROMPTS = [
  'Tell me about yourself and why you chose your engineering branch.',
  'Describe a technical challenge you faced during a project and how you solved it.',
  'Why should a software company hire you over other engineering graduates?',
  'Explain one complex technical concept in simple words a non-engineer can understand.',
  'Tell me about a time you worked in a team with conflicting opinions.',
];

export const EnglishCoachView: React.FC<EnglishCoachViewProps> = ({
  profile,
  sessions,
  onSaveSession,
}) => {
  const [mode, setMode] = useState<EnglishCoachMode>('grammar');
  const [studentInput, setStudentInput] = useState('');
  const [selectedInterviewPrompt, setSelectedInterviewPrompt] = useState(
    INTERVIEW_COMMUNICATION_PROMPTS[0]
  );
  const [dailyChallenge, setDailyChallenge] = useState<DailyEnglishChallenge | null>(null);
  const [challengeLoading, setChallengeLoading] = useState(false);

  const [activeSession, setActiveSession] = useState<EnglishCoachSession | null>(
    sessions[0] ?? null
  );
  const [evaluating, setEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const handleLoadDailyChallenge = async () => {
    setErrorMsg('');
    setChallengeLoading(true);
    try {
      const challenge = await fetchDailyEnglishChallenge(profile);
      setDailyChallenge(challenge);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load daily English practice.'
      );
    } finally {
      setChallengeLoading(false);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (studentInput.trim().length < 10) {
      setErrorMsg('Please write at least 10 characters for personalized English coaching.');
      return;
    }

    const promptUsed =
      mode === 'daily'
        ? dailyChallenge?.dailyPrompt || 'Daily engineering English practice'
        : mode === 'interview'
        ? selectedInterviewPrompt
        : 'Grammar correction & professional phrasing';

    setEvaluating(true);
    try {
      const result = await evaluateEnglishPractice({
        profile,
        mode,
        promptUsed,
        studentInput: studentInput.trim(),
      });
      const saved = await onSaveSession(result);
      setActiveSession(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to evaluate your text.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleCopyImproved = async () => {
    if (!activeSession?.improvedText) return;
    try {
      await navigator.clipboard.writeText(activeSession.improvedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher & Workspace */}
      <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              English Communication Coach
            </h2>
            <p className="text-xs text-slate-400">
              Improve grammar, workplace vocabulary, daily writing clarity, and spoken interview communication with real Gemini feedback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#080E1E] border border-slate-800 p-1 rounded-lg">
            {(
              [
                { id: 'grammar', label: 'Grammar Check', icon: BookOpenCheck },
                { id: 'daily', label: 'Daily Practice & Vocab', icon: Languages },
                { id: 'interview', label: 'Interview Practice', icon: Mic },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setErrorMsg('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === tab.id
                      ? 'bg-blue-600/25 text-white border border-blue-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Challenge Section */}
        {mode === 'daily' && (
          <div className="rounded-lg bg-[#080E1E] border border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-blue-400">
                  {dailyChallenge ? dailyChallenge.focusSkill : 'Daily Engineering English'}
                </p>
                <p className="text-sm font-medium text-white mt-0.5">
                  {dailyChallenge
                    ? dailyChallenge.dailyPrompt
                    : 'Generate today’s personalized prompt and 5 high-impact vocabulary words.'}
                </p>
              </div>
              <button
                type="button"
                disabled={challengeLoading}
                onClick={handleLoadDailyChallenge}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${challengeLoading ? 'animate-spin' : ''}`} />
                <span>{dailyChallenge ? 'New Challenge' : 'Load Daily Challenge'}</span>
              </button>
            </div>

            {dailyChallenge && (
              <>
                <p className="text-xs text-emerald-300">{dailyChallenge.miniTask}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {dailyChallenge.vocabulary.map((v, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#0D152B] border border-slate-800 p-3 space-y-1"
                    >
                      <p className="text-xs font-bold text-white">{v.word}</p>
                      <p className="text-[11px] text-blue-400">{v.partOfSpeech}</p>
                      <p className="text-[11px] text-slate-300 leading-snug">{v.meaning}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Interview Prompt Picker */}
        {mode === 'interview' && (
          <div className="space-y-1.5">
            <label htmlFor="eng-prompt" className="block text-xs text-slate-400">
              Choose an interview communication prompt
            </label>
            <select
              id="eng-prompt"
              value={selectedInterviewPrompt}
              onChange={(e) => setSelectedInterviewPrompt(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {INTERVIEW_COMMUNICATION_PROMPTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        )}

        <form onSubmit={handleEvaluate} className="space-y-3">
          <label htmlFor="eng-input" className="block text-xs font-medium text-slate-300">
            {mode === 'grammar'
              ? 'Paste your sentence, email, or paragraph'
              : mode === 'daily'
              ? 'Write your response to the daily prompt (try using the vocabulary words)'
              : 'Draft your spoken interview response'}
          </label>
          <textarea
            id="eng-input"
            rows={5}
            value={studentInput}
            onChange={(e) => setStudentInput(e.target.value)}
            placeholder={
              mode === 'grammar'
                ? 'Example: I am final year engineering student and I wants to apply for software engineer role...'
                : mode === 'daily'
                ? 'Write 3–6 clear sentences responding to the prompt above...'
                : 'Practice answering clearly using Situation, Task, Action, and Result...'
            }
            className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {studentInput.trim().length} characters
            </span>
            <button
              type="submit"
              disabled={evaluating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
            >
              {evaluating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Coaching...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Get Coach Feedback</span>
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {errorMsg}
          </div>
        )}
      </div>

      {/* Feedback + History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8">
          {evaluating ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto" />
              <p className="text-sm font-medium text-white">
                Checking grammar, tone, vocabulary, and clarity...
              </p>
            </div>
          ) : activeSession ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-blue-400 capitalize">
                    {activeSession.mode} Coaching Review
                  </p>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activeSession.summary}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="font-mono text-3xl font-bold text-white tabular-nums">
                    {activeSession.score}%
                  </p>
                  <p className="text-xs text-slate-400">Clarity Score</p>
                </div>
              </div>

              {/* Polished Rewrite */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-emerald-300">
                    Polished Professional Version
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopyImproved}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-slate-300 bg-slate-800 hover:bg-slate-700"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="rounded-lg bg-emerald-950/20 border border-emerald-500/30 p-4 text-sm text-emerald-100 leading-relaxed">
                  {activeSession.improvedText}
                </p>
              </div>

              {/* Specific Corrections */}
              {activeSession.corrections.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-300">Grammar & Phrasing Fixes</h3>
                  <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#080E1E]">
                    {activeSession.corrections.map((c, idx) => (
                      <div key={idx} className="p-3.5 space-y-1">
                        <p className="text-xs">
                          <span className="line-through text-rose-300 mr-2">{c.original}</span>
                          <span className="text-slate-500 mr-2">→</span>
                          <span className="text-emerald-300 font-medium">{c.corrected}</span>
                        </p>
                        <p className="text-xs text-slate-400">{c.rule}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Vocabulary Upgrades */}
              {activeSession.vocabulary.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-300">
                    Vocabulary Upgrades
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {activeSession.vocabulary.map((v, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-[#080E1E] border border-slate-800 p-3.5 space-y-1"
                      >
                        <p className="text-sm font-semibold text-white">
                          {v.word}{' '}
                          <span className="text-xs font-normal text-blue-400">
                            ({v.partOfSpeech})
                          </span>
                        </p>
                        <p className="text-xs text-slate-300">{v.meaning}</p>
                        <p className="text-[11px] text-slate-400 italic">“{v.example}”</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeSession.suggestions.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-400">
                    Personalized Improvement Suggestions
                  </h3>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300 list-disc pl-5">
                    {activeSession.suggestions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
              <Languages className="h-10 w-10 text-slate-500 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">
                Start Practicing Workplace English
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Use Grammar Check, Daily Practice & Vocab, or Interview Practice above to build confident engineering communication.
              </p>
            </div>
          )}
        </div>

        {/* History */}
        <div className="xl:col-span-4 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <History className="h-4 w-4 text-blue-400" />
            <h3 className="font-display text-base font-semibold text-white">Practice History</h3>
          </div>
          {sessions.length > 0 ? (
            <div className="divide-y divide-slate-800/80">
              {sessions.slice(0, 12).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSession(s)}
                  className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 opacity-85 hover:opacity-100"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold capitalize ${
                        activeSession?.id === s.id ? 'text-blue-400' : 'text-slate-300'
                      }`}
                    >
                      {s.mode}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{s.studentInput}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-white tabular-nums shrink-0">
                    {s.score}%
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-4 text-center">
              No English coaching sessions logged yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
