import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  History,
  Loader2,
  MessageSquare,
  Play,
  Send,
  Sparkles,
} from 'lucide-react';
import { evaluateMockInterview, generateInterviewQuestions } from '../services/api';
import type {
  InterviewQuestion,
  InterviewType,
  MockInterviewSession,
  RoadmapLevel,
  StudentProfile,
} from '../types';

interface MockInterviewViewProps {
  profile: StudentProfile;
  interviews: MockInterviewSession[];
  onSaveInterview: (
    interview: Omit<MockInterviewSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
  ) => Promise<MockInterviewSession>;
}

export const MockInterviewView: React.FC<MockInterviewViewProps> = ({
  profile,
  interviews,
  onSaveInterview,
}) => {
  const [targetRole, setTargetRole] = useState(
    profile.careerGoal || 'Software Development Engineer'
  );
  const [interviewType, setInterviewType] = useState<InterviewType>('Mixed');
  const [difficulty, setDifficulty] = useState<RoadmapLevel>('Intermediate');

  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showHints, setShowHints] = useState<Record<string, boolean>>({});
  const [activeEvaluation, setActiveEvaluation] = useState<MockInterviewSession | null>(
    interviews[0] ?? null
  );

  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const avgScore = useMemo(() => {
    if (!interviews.length) return 0;
    return Math.round(interviews.reduce((acc, i) => acc + i.overallScore, 0) / interviews.length);
  }, [interviews]);

  const handleStartInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (targetRole.trim().length < 2) {
      setErrorMsg('Please enter a target interview role.');
      return;
    }

    setGenerating(true);
    try {
      const generated = await generateInterviewQuestions({
        profile,
        targetRole: targetRole.trim(),
        interviewType,
        difficulty,
      });
      setQuestions(generated);
      setAnswers({});
      setShowHints({});
      setActiveEvaluation(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to generate interview questions.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleEvaluate = async () => {
    setErrorMsg('');
    const hasAnyAnswer = questions.some((q) => (answers[q.id] || '').trim().length > 0);
    if (!hasAnyAnswer) {
      setErrorMsg('Please answer at least one question before submitting for evaluation.');
      return;
    }

    setEvaluating(true);
    try {
      const evaluation = await evaluateMockInterview({
        targetRole: targetRole.trim(),
        interviewType,
        difficulty,
        entries: questions.map((q) => ({
          questionId: q.id,
          type: q.type,
          topic: q.topic,
          question: q.question,
          studentAnswer: (answers[q.id] || '').trim(),
        })),
      });
      const saved = await onSaveInterview(evaluation);
      setActiveEvaluation(saved);
      setQuestions([]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to evaluate interview responses.'
      );
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Setup Card */}
      <form
        onSubmit={handleStartInterview}
        className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              AI Mock Interview Studio
            </h2>
            <p className="text-xs text-slate-400">
              Practice Technical and HR interview questions, receive detailed answer evaluations, pinpoint weak areas, and track interview readiness.
            </p>
          </div>
          <div className="text-left md:text-right shrink-0">
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {interviews.length > 0 ? `${avgScore}%` : '—'}
            </p>
            <p className="text-xs text-slate-400 tabular-nums">
              Avg across {interviews.length} {interviews.length === 1 ? 'session' : 'sessions'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label htmlFor="int-role" className="block text-xs text-slate-400 mb-1">
              Target Role
            </label>
            <input
              id="int-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Backend Engineer Intern"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="int-type" className="block text-xs text-slate-400 mb-1">
              Interview Type
            </label>
            <select
              id="int-type"
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value as InterviewType)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="Mixed">Mixed (3 Tech + 2 HR)</option>
              <option value="Technical">Technical Only</option>
              <option value="HR">HR & Behavioral Only</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="int-diff" className="block text-xs text-slate-400 mb-1">
              Difficulty
            </label>
            <select
              id="int-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as RoadmapLevel)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={generating || evaluating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Starting...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Start Round</span>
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

      {/* Active Questions Form */}
      {questions.length > 0 && (
        <div className="rounded-xl bg-[#0D152B] border border-blue-500/35 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Mock Round Active: {targetRole}
              </h3>
              <p className="text-xs text-slate-400">
                Type clear, structured answers as you would explain them to an interviewer.
              </p>
            </div>
            <span className="font-mono text-xs text-blue-300 tabular-nums">
              {questions.filter((q) => (answers[q.id] || '').trim().length > 0).length} /{' '}
              {questions.length} answered
            </span>
          </div>

          <div className="space-y-6">
            {questions.map((q, idx) => (
              <div key={q.id} className="space-y-2.5 pb-5 border-b border-slate-800/80 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-blue-400 tabular-nums">
                      Q{idx + 1}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span
                      className={`font-medium ${
                        q.type === 'Technical' ? 'text-violet-300' : 'text-emerald-300'
                      }`}
                    >
                      {q.type}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-slate-400">{q.topic}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setShowHints((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    {showHints[q.id] ? 'Hide Hint' : 'Show Hint'}
                  </button>
                </div>

                <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
                  {q.question}
                </p>

                {showHints[q.id] && (
                  <p className="text-xs text-blue-200/90 bg-blue-950/30 border border-blue-500/25 rounded-lg px-3 py-2">
                    Hint: {q.hint}
                  </p>
                )}

                <textarea
                  rows={3}
                  value={answers[q.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Write your interview answer here..."
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setQuestions([])}
              disabled={evaluating}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700"
            >
              Cancel Round
            </button>
            <button
              type="button"
              disabled={evaluating}
              onClick={handleEvaluate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
            >
              {evaluating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Evaluating Answers...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Submit for AI Feedback</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Results & History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8">
          {evaluating ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto" />
              <p className="text-sm font-medium text-white">
                Scoring your technical depth and communication clarity...
              </p>
            </div>
          ) : activeEvaluation ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-blue-400">
                      {activeEvaluation.interviewType} Round
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEvaluation.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEvaluation.readinessLevel}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {activeEvaluation.targetRole}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activeEvaluation.summary}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="font-mono text-3xl font-bold text-white tabular-nums">
                    {activeEvaluation.overallScore}%
                  </p>
                  <p className="text-xs text-slate-400">Overall Score</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg bg-emerald-950/20 border border-emerald-500/30 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Strengths</span>
                  </div>
                  <ul className="space-y-1 text-xs sm:text-sm text-slate-200 list-disc pl-4">
                    {activeEvaluation.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg bg-amber-950/20 border border-amber-500/30 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <AlertCircle className="h-4 w-4" />
                    <span>Weak Areas to Focus On</span>
                  </div>
                  <ul className="space-y-1 text-xs sm:text-sm text-slate-200 list-disc pl-4">
                    {activeEvaluation.weakAreas.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-display text-base font-semibold text-white">
                  Question-by-Question Feedback
                </h4>
                <div className="divide-y divide-slate-800/80">
                  {activeEvaluation.entries.map((entry, idx) => (
                    <div key={entry.questionId} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-0.5">
                          <p className="text-xs text-slate-400">
                            Q{idx + 1} · {entry.type} · {entry.topic}
                          </p>
                          <p className="text-sm font-semibold text-white">{entry.question}</p>
                        </div>
                        <span className="font-mono text-sm font-bold text-blue-300 tabular-nums shrink-0">
                          {entry.score}/10
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 bg-[#080E1E] border border-slate-800 rounded-lg p-3">
                        <span className="font-medium text-slate-300">Your Answer: </span>
                        {entry.studentAnswer || 'No answer submitted.'}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {entry.feedback}
                      </p>
                      {entry.improvementTip && (
                        <p className="text-xs text-amber-200/90">
                          <span className="font-semibold">Tip: </span>
                          {entry.improvementTip}
                        </p>
                      )}
                      {entry.sampleStrongAnswer && (
                        <p className="text-xs text-emerald-200/90 bg-emerald-950/15 border border-emerald-500/20 rounded-lg p-3 leading-relaxed">
                          <span className="font-semibold">Model Answer: </span>
                          {entry.sampleStrongAnswer}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : questions.length === 0 ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
              <MessageSquare className="h-10 w-10 text-slate-500 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">
                No Mock Interview Results Yet
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Enter your target role above and click Start Round to practice realistic Technical and HR interview questions.
              </p>
            </div>
          ) : null}
        </div>

        {/* Performance History */}
        <div className="xl:col-span-4 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <History className="h-4 w-4 text-blue-400" />
            <h3 className="font-display text-base font-semibold text-white">
              Interview Performance History
            </h3>
          </div>

          {interviews.length > 0 ? (
            <div className="divide-y divide-slate-800/80">
              {interviews.slice(0, 12).map((item) => {
                const isSelected = activeEvaluation?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveEvaluation(item);
                      setQuestions([]);
                    }}
                    className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 hover:opacity-100 opacity-85 transition-opacity"
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          isSelected ? 'text-blue-400' : 'text-white'
                        }`}
                      >
                        {item.targetRole}
                      </p>
                      <p className="text-xs text-slate-400">
                        {item.interviewType} · {item.difficulty}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-white tabular-nums shrink-0">
                      {item.overallScore}%
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-4 text-center space-y-2">
              <Sparkles className="h-6 w-6 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">
                Completed mock interviews and scores will be tracked here automatically.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
