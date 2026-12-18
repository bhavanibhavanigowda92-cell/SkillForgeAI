import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { PROGRAMMING_LANGUAGES, QUIZ_SUBJECTS } from '../data/constants';
import { generateQuiz } from '../services/api';
import type { GeneratedQuiz, QuizAttempt, RoadmapLevel } from '../types';

interface QuizViewProps {
  quizHistory: QuizAttempt[];
  onRecordAttempt: (
    attempt: Omit<QuizAttempt, 'id' | 'uid' | 'createdAt' | 'completedAtIso'>
  ) => Promise<QuizAttempt>;
}

export const QuizView: React.FC<QuizViewProps> = ({ quizHistory, onRecordAttempt }) => {
  const [selectedSubject, setSelectedSubject] = useState(QUIZ_SUBJECTS[0]);
  const [customSubject, setCustomSubject] = useState('');
  const [programmingLanguage, setProgrammingLanguage] = useState(PROGRAMMING_LANGUAGES[0]);
  const [difficulty, setDifficulty] = useState<RoadmapLevel>('Intermediate');
  const [focusArea, setFocusArea] = useState('');

  const [activeQuiz, setActiveQuiz] = useState<GeneratedQuiz | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [evaluatedAttempt, setEvaluatedAttempt] = useState<QuizAttempt | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const effectiveSubject = customSubject.trim() || selectedSubject;

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (effectiveSubject.length < 2) {
      setErrorMsg('Please select or enter a valid engineering subject.');
      return;
    }

    setIsLoading(true);
    setEvaluatedAttempt(null);
    try {
      const quiz = await generateQuiz({
        subject: effectiveSubject,
        programmingLanguage,
        difficulty,
        focusArea: focusArea.trim() || undefined,
      });
      setActiveQuiz(quiz);
      setCurrentIdx(0);
      setAnswers(new Array(quiz.questions.length).fill(-1));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not generate quiz right now. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (optionIndex: number) => {
    if (!activeQuiz || evaluatedAttempt) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = optionIndex;
      return next;
    });
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    if (answers.some((a) => a < 0)) {
      setErrorMsg('Please answer all 5 questions before submitting.');
      return;
    }
    setErrorMsg('');

    const correctCount = activeQuiz.questions.reduce((acc, q, idx) => {
      return acc + (answers[idx] === q.correctIndex ? 1 : 0);
    }, 0);
    const total = activeQuiz.questions.length;
    const percentage = Math.round((correctCount / total) * 100);

    setIsSaving(true);
    try {
      const saved = await onRecordAttempt({
        quizTitle: activeQuiz.quizTitle,
        subject: activeQuiz.subject,
        programmingLanguage: activeQuiz.programmingLanguage,
        difficulty: activeQuiz.difficulty,
        score: correctCount,
        totalQuestions: total,
        percentage,
        answers,
        questions: activeQuiz.questions,
      });
      setEvaluatedAttempt(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save quiz result.');
    } finally {
      setIsSaving(false);
    }
  };

  const answeredCount = answers.filter((a) => a >= 0).length;

  return (
    <div className="space-y-6">
      {/* Configurator */}
      <form
        onSubmit={handleGenerateQuiz}
        className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5"
      >
        <div className="border-b border-slate-800 pb-4">
          <h2 className="font-display text-lg font-semibold text-white">
            AI Technical Quiz Generator
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Select a subject, programming language, and difficulty level. Answers and explanations are revealed only after you submit all 5 questions.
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

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label htmlFor="quiz-subject" className="block text-xs font-medium text-slate-300 mb-1.5">
              Subject
            </label>
            <select
              id="quiz-subject"
              value={selectedSubject}
              onChange={(e) => {
                setSelectedSubject(e.target.value);
                setCustomSubject('');
              }}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {QUIZ_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="quiz-lang" className="block text-xs font-medium text-slate-300 mb-1.5">
              Programming Language
            </label>
            <select
              id="quiz-lang"
              value={programmingLanguage}
              onChange={(e) => setProgrammingLanguage(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {PROGRAMMING_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
              <option value="Language-Agnostic">Language-Agnostic</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <span className="block text-xs font-medium text-slate-300 mb-1.5">Difficulty Level</span>
            <div className="grid grid-cols-3 p-1 rounded-lg bg-[#080E1E] border border-slate-700">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                    difficulty === lvl
                      ? 'bg-blue-600/30 text-white border border-blue-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Start Quiz</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="quiz-custom" className="block text-xs font-medium text-slate-400 mb-1">
              Optional Custom Subject Override
            </label>
            <input
              id="quiz-custom"
              type="text"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="e.g., Compiler Design, Embedded C, Thermodynamics"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-800 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="quiz-focus" className="block text-xs font-medium text-slate-400 mb-1">
              Optional Sub-Topic Focus
            </label>
            <input
              id="quiz-focus"
              type="text"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              placeholder="e.g., Graph Algorithms, Deadlocks, Async/Await"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-800 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </form>

      {/* Active Quiz or Evaluated Results */}
      {isLoading ? (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
          <Loader2 className="h-9 w-9 animate-spin text-blue-400 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            Generating 5 {difficulty} Questions on {effectiveSubject}
          </h3>
          <p className="text-sm text-slate-400">
            Language context: {programmingLanguage}...
          </p>
        </div>
      ) : evaluatedAttempt ? (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <p className="text-xs text-slate-400">
                Quiz Evaluated · {evaluatedAttempt.subject} · {evaluatedAttempt.programmingLanguage} ·{' '}
                {evaluatedAttempt.difficulty}
              </p>
              <h3 className="font-display text-2xl font-bold text-white mt-1">
                Score: {evaluatedAttempt.score} / {evaluatedAttempt.totalQuestions}{' '}
                <span className="font-mono text-blue-400 tabular-nums">
                  ({evaluatedAttempt.percentage}%)
                </span>
              </h3>
            </div>

            <button
              type="button"
              onClick={() => {
                setEvaluatedAttempt(null);
                setActiveQuiz(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Take Another Quiz</span>
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {evaluatedAttempt.questions.map((q, idx) => {
              const userChoice = evaluatedAttempt.answers[idx];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div key={q.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400 tabular-nums">
                        Question {idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-400">{q.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isCorrect ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Correct
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3.5 w-3.5" />
                            Incorrect
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-medium text-white whitespace-pre-wrap">
                      {q.question}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {q.options.map((opt, optIdx) => {
                      const isCorrectOption = optIdx === q.correctIndex;
                      const isUserSelected = optIdx === userChoice;
                      let style = 'bg-[#080E1E] border-slate-800 text-slate-400';
                      if (isCorrectOption) {
                        style = 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200';
                      } else if (isUserSelected && !isCorrectOption) {
                        style = 'bg-rose-950/40 border-rose-500/50 text-rose-200';
                      }
                      return (
                        <div key={optIdx} className={`rounded-lg border px-3 py-2 ${style}`}>
                          <span className="font-mono mr-2">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300 bg-[#080E1E] border border-slate-800/80 rounded-lg p-3.5 leading-relaxed">
                    <span className="font-semibold text-blue-300">Explanation: </span>
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : activeQuiz ? (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs text-slate-400">
                {activeQuiz.subject} · {activeQuiz.programmingLanguage} · {activeQuiz.difficulty}
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                {activeQuiz.quizTitle}
              </h3>
            </div>
            <div className="font-mono text-xs text-slate-300 tabular-nums">
              Question {currentIdx + 1} of {activeQuiz.questions.length} · {answeredCount}/
              {activeQuiz.questions.length} answered
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeQuiz.questions.map((q, idx) => {
              const answered = answers[idx] >= 0;
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-8 flex-1 rounded-lg font-mono text-xs font-semibold transition-colors tabular-nums ${
                    isCurrent
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                      : answered
                      ? 'bg-blue-600/20 text-blue-200 border border-blue-500/40'
                      : 'bg-[#080E1E] text-slate-400 border border-slate-800 hover:border-slate-600'
                  }`}
                >
                  Q{idx + 1}
                </button>
              );
            })}
          </div>

          {(() => {
            const q = activeQuiz.questions[currentIdx];
            if (!q) return null;
            return (
              <div className="space-y-4">
                <p className="text-xs text-blue-400 font-medium">Topic: {q.topic}</p>
                <h4 className="text-base sm:text-lg font-medium text-white leading-relaxed whitespace-pre-wrap">
                  {q.question}
                </h4>

                <div className="space-y-2.5 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[currentIdx] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(optIdx)}
                        className={`w-full text-left flex items-start gap-3 rounded-lg border px-4 py-3.5 text-sm transition-colors ${
                          selected
                            ? 'bg-blue-600/20 border-blue-500 text-white'
                            : 'bg-[#080E1E] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                        }`}
                      >
                        <span className="font-mono text-xs font-semibold mt-0.5 text-slate-400">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="leading-relaxed">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            {currentIdx < activeQuiz.questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((i) => Math.min(activeQuiz.questions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500"
              >
                <span>Next Question</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSubmitQuiz}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>Submit & Evaluate</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-10 text-center space-y-3">
          <HelpCircle className="h-10 w-10 text-slate-500 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            Ready to Test Your Fundamentals?
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Select a subject, programming language, and difficulty level above to generate a fresh 5-question Gemini AI quiz.
          </p>
        </div>
      )}

      {/* Quiz History Table */}
      <section className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">
            Saved Quiz History
          </h3>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {quizHistory.length} {quizHistory.length === 1 ? 'attempt' : 'attempts'}
          </span>
        </div>

        {quizHistory.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Subject</th>
                  <th className="py-2.5 px-4 font-medium">Language</th>
                  <th className="py-2.5 px-4 font-medium">Difficulty</th>
                  <th className="py-2.5 px-4 font-medium text-right">Score</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {quizHistory.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-slate-900/30">
                    <td className="py-3 pr-4 font-medium text-white">{attempt.subject}</td>
                    <td className="py-3 px-4 text-slate-300">{attempt.programmingLanguage}</td>
                    <td className="py-3 px-4 text-slate-400">{attempt.difficulty}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-white">
                      {attempt.score}/{attempt.totalQuestions} ({attempt.percentage}%)
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-xs text-slate-400 tabular-nums">
                      {attempt.completedAtIso
                        ? new Date(attempt.completedAtIso).toLocaleDateString()
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            No quizzes completed yet. Completed attempts save automatically to your Firestore profile.
          </p>
        )}
      </section>
    </div>
  );
};
