import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  History,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { runCodingMentor } from '../services/api';
import type { CodingLanguage, CodingSession } from '../types';

interface CodingMentorViewProps {
  sessions: CodingSession[];
  onSaveSession: (
    session: Omit<CodingSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
  ) => Promise<CodingSession>;
}

const SUPPORTED_LANGUAGES: CodingLanguage[] = ['C', 'C++', 'Java', 'Python', 'JavaScript'];

const STARTER_TEMPLATES: Record<CodingLanguage, string> = {
  C: `#include <stdio.h>

int main() {
    int n = 5;
    int sum = 0;
    for (int i = 1; i <= n; i++) {
        sum = sum + i;
    }
    printf("Sum: %d\\n", sum);
    return 0;
}`,
  'C++': `#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> nums = {2, 7, 11, 15};
    int target = 9;
    for (int i = 0; i <= nums.size(); i++) {
        for (int j = i + 1; j < nums.size(); j++) {
            if (nums[i] + nums[j] == target) {
                cout << i << ", " << j << endl;
            }
        }
    }
    return 0;
}`,
  Java: `public class Main {
    public static int factorial(int n) {
        if (n == 0) return 1;
        return n * factorial(n - 1);
    }

    public static void main(String[] args) {
        System.out.println(factorial(5));
    }
}`,
  Python: `def find_average(numbers):
    total = 0
    for n in numbers:
        total += n
    return total / len(numbers)

print(find_average([10, 20, 30]))`,
  JavaScript: `function reverseWords(sentence) {
  const words = sentence.split(" ");
  let result = "";
  for (let i = words.length; i >= 0; i--) {
    result += words[i] + " ";
  }
  return result.trim();
}

console.log(reverseWords("SkillForge AI Mentor"));`,
};

export const CodingMentorView: React.FC<CodingMentorViewProps> = ({
  sessions,
  onSaveSession,
}) => {
  const [language, setLanguage] = useState<CodingLanguage>('Python');
  const [code, setCode] = useState('');
  const [goal, setGoal] = useState('');
  const [activeResult, setActiveResult] = useState<CodingSession | null>(sessions[0] ?? null);
  const [activeTab, setActiveTab] = useState<'explanation' | 'errors' | 'corrected' | 'example'>(
    'explanation'
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const lineCount = useMemo(() => Math.max(1, code.split(/\r?\n/).length), [code]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (code.trim().length < 3) {
      setErrorMsg('Please enter or paste a code snippet before running analysis.');
      return;
    }

    setLoading(true);
    try {
      const analysis = await runCodingMentor({
        language,
        code: code.trim(),
        goal: goal.trim() || undefined,
      });
      const saved = await onSaveSession(analysis);
      setActiveResult(saved);
      setActiveTab(saved.errorsFound.length > 0 ? 'errors' : 'explanation');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to analyze code right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleSelectHistory = (item: CodingSession) => {
    setActiveResult(item);
    setLanguage(item.language);
    setCode(item.code);
    setGoal(item.goal);
    setActiveTab('explanation');
    setErrorMsg('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Code Input Card */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              AI Coding Mentor
            </h2>
            <p className="text-xs text-slate-400">
              Analyze C, C++, Java, Python, or JavaScript code line by line, catch bugs, view corrections, and learn with beginner-friendly examples.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#080E1E] border border-slate-800 p-1 rounded-lg">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === lang
                    ? 'bg-blue-600/25 text-white border border-blue-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="mentor-code" className="text-xs font-medium text-slate-300">
              Source Code ({language})
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCode(STARTER_TEMPLATES[language]);
                  setErrorMsg('');
                }}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
              >
                Load {language} Template
              </button>
              {code && (
                <button
                  type="button"
                  onClick={() => setCode('')}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-300 whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex rounded-lg bg-[#080E1E] border border-slate-700 overflow-hidden focus-within:border-blue-500">
            <div
              aria-hidden="true"
              className="hidden sm:block select-none py-3 px-2.5 bg-[#060B18] border-r border-slate-800 text-right font-mono text-xs leading-6 text-slate-600 tabular-nums min-w-[2.5rem]"
            >
              {Array.from({ length: lineCount }).map((_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              id="mentor-code"
              rows={9}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              placeholder={`Paste your ${language} code here for line-by-line mentoring, bug detection, and improved examples...`}
              className="flex-1 w-full bg-transparent px-3.5 py-3 font-mono text-xs sm:text-sm leading-6 text-slate-100 placeholder-slate-500 focus:outline-none resize-y"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1">
            <label htmlFor="mentor-goal" className="block text-xs text-slate-400 mb-1">
              What do you want help with? (Optional)
            </label>
            <input
              id="mentor-goal"
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Find why this loop crashes or explain recursion simply"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Code...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Analyze & Mentor</span>
              </>
            )}
          </button>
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

      {/* Main Results + History Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {loading ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto" />
              <p className="text-sm font-medium text-white">
                Reviewing your {language} code line by line...
              </p>
              <p className="text-xs text-slate-400">
                Checking syntax, logic edge cases, complexity, and preparing a beginner-friendly example.
              </p>
            </div>
          ) : activeResult ? (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-5">
              {/* Summary */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-blue-400">{activeResult.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Time: {activeResult.timeComplexity}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Space: {activeResult.spaceComplexity}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Mentor Code Review
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{activeResult.summary}</p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="font-mono text-2xl font-bold text-white tabular-nums">
                    {activeResult.errorsFound.length}
                  </p>
                  <p className="text-xs text-slate-400">
                    {activeResult.errorsFound.length === 1 ? 'Issue / note' : 'Issues / notes'}
                  </p>
                </div>
              </div>

              {/* Result Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 bg-[#080E1E] border border-slate-800 p-1 rounded-lg">
                {(
                  [
                    { id: 'explanation', label: 'Line-by-Line', icon: BookOpen },
                    {
                      id: 'errors',
                      label: `Errors & Fixes (${activeResult.errorsFound.length})`,
                      icon: AlertTriangle,
                    },
                    { id: 'corrected', label: 'Corrected Code', icon: CheckCircle2 },
                    { id: 'example', label: 'Beginner Example', icon: Lightbulb },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        activeTab === tab.id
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

              {/* Tab Content */}
              {activeTab === 'explanation' && (
                <div className="divide-y divide-slate-800/80">
                  {activeResult.lineByLineExplanation.map((line, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                      <span className="font-mono text-xs font-semibold text-blue-400 tabular-nums shrink-0 mt-0.5 w-10">
                        L{line.lineNumber}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        {line.codeSnippet && (
                          <code className="block font-mono text-xs text-slate-200 bg-[#080E1E] border border-slate-800 rounded px-2.5 py-1 overflow-x-auto">
                            {line.codeSnippet}
                          </code>
                        )}
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {line.explanation}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'errors' && (
                <div className="space-y-3">
                  {activeResult.errorsFound.length > 0 ? (
                    activeResult.errorsFound.map((err, idx) => {
                      const severityClass =
                        err.severity === 'Error'
                          ? 'text-rose-400 border-rose-500/30 bg-rose-950/20'
                          : err.severity === 'Warning'
                          ? 'text-amber-300 border-amber-500/30 bg-amber-950/20'
                          : 'text-blue-300 border-blue-500/30 bg-blue-950/20';
                      return (
                        <div
                          key={idx}
                          className={`rounded-lg border p-4 space-y-1.5 ${severityClass}`}
                        >
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span className="font-mono tabular-nums">Line {err.line}</span>
                            <span aria-hidden="true">·</span>
                            <span>{err.severity}</span>
                          </div>
                          <p className="text-sm text-white">{err.issue}</p>
                          <p className="text-xs text-slate-300">
                            <span className="font-medium text-emerald-300">Fix: </span>
                            {err.suggestion}
                          </p>
                        </div>
                      );
                    })
                  ) : (
                    <div className="rounded-lg bg-emerald-950/20 border border-emerald-500/30 p-5 text-center space-y-1">
                      <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto" />
                      <p className="text-sm font-semibold text-white">No major bugs detected</p>
                      <p className="text-xs text-slate-300">
                        Review the Line-by-Line or Corrected Code tabs for style and clarity tips.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'corrected' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">
                      Clean, working {activeResult.language} solution
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeResult.correctedCode, 'corrected')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700"
                    >
                      {copiedField === 'corrected' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="rounded-lg bg-[#080E1E] border border-slate-800 p-4 font-mono text-xs sm:text-sm text-slate-100 overflow-x-auto leading-6">
                    <code>{activeResult.correctedCode}</code>
                  </pre>
                </div>
              )}

              {activeTab === 'example' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">
                      {activeResult.beginnerExample.title}
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeResult.beginnerExample.code, 'example')}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700"
                    >
                      {copiedField === 'example' ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedField === 'example' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="rounded-lg bg-[#080E1E] border border-slate-800 p-4 font-mono text-xs sm:text-sm text-slate-100 overflow-x-auto leading-6">
                    <code>{activeResult.beginnerExample.code}</code>
                  </pre>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {activeResult.beginnerExample.explanation}
                  </p>
                </div>
              )}

              {activeResult.nextTips.length > 0 && (
                <div className="pt-4 border-t border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-slate-400">Next Study Tips</p>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300 list-disc pl-5">
                    {activeResult.nextTips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
              <Code2 className="h-10 w-10 text-slate-500 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">
                Ready to Review Your Code
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Paste any C, C++, Java, Python, or JavaScript program above (or load a starter template) and click Analyze & Mentor.
              </p>
            </div>
          )}
        </div>

        {/* History Sidebar */}
        <div className="xl:col-span-4 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <History className="h-4 w-4 text-blue-400" />
            <h3 className="font-display text-base font-semibold text-white">
              Saved Review History
            </h3>
          </div>

          {sessions.length > 0 ? (
            <div className="divide-y divide-slate-800/80">
              {sessions.slice(0, 10).map((item) => {
                const isSelected = activeResult?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectHistory(item)}
                    className={`w-full text-left py-3 first:pt-0 last:pb-0 transition-colors ${
                      isSelected ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span
                        className={`text-xs font-semibold ${
                          isSelected ? 'text-blue-400' : 'text-slate-300'
                        }`}
                      >
                        {item.language}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {item.errorsFound.length} issues
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 truncate">{item.summary}</p>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-4 text-center">
              No saved coding sessions yet. Reviews are automatically stored in your personal Firestore history.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
