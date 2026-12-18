import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import type { PublicRoute } from '../types';

interface LandingPageProps {
  onNavigate: (route: PublicRoute) => void;
}

const BANNER_URL = '/src/assets/images/skillforge_blueprint_banner_1797243995052.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [bannerError, setBannerError] = useState(false);

  return (
    <div className="min-h-screen bg-[#070D1D] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-slate-800/80 bg-[#070D1D]/90 backdrop-blur-md flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus:outline-none"
        >
          SkillForge AI
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Capabilities
          </a>
          <a href="#workflow" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Workflow
          </a>
          <a href="#privacy" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Student Privacy
          </a>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Student Login
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-all whitespace-nowrap shrink-0"
          >
            Register Account
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-sm font-medium text-blue-400">
                Engineering Student Platform · Discover Your Skills. Build Your Future.
              </p>
              <h1
                className="font-display font-bold text-white tracking-tight leading-[1.1] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)' }}
              >
                Measure your technical readiness and build a structured engineering career path.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                SkillForge AI helps university engineering students diagnose skill gaps with Gemini AI, follow a personalized 30-day roadmap, verify fundamentals through adaptive quizzes, and map skills to real technology careers.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-all whitespace-nowrap"
                >
                  <span>Create Student Account</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-5 py-3 rounded-lg text-sm font-medium text-slate-200 bg-[#0D152B] border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap"
                >
                  Sign In to Dashboard
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-800/90 bg-[#0D152B] aspect-video lg:aspect-[4/3]">
                {!bannerError ? (
                  <img
                    src={BANNER_URL}
                    alt="SkillForge AI geometric engineering architecture illustration"
                    referrerPolicy="no-referrer"
                    onError={() => setBannerError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B1430] via-[#121D3D] to-[#1A143D] flex items-center justify-center p-8 text-center">
                    <p className="font-display text-lg font-semibold text-slate-200">
                      SkillForge AI Workspace
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section
          id="capabilities"
          className="border-t border-slate-800/80 bg-[#0A1124]/60 py-16 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Four integrated modules built for engineering semesters
              </h2>
              <p className="text-sm sm:text-base text-slate-400">
                Every new account starts with a clean workspace populated solely by your own inputs, assessments, and progress.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  num: '01.',
                  title: 'AI Skill Gap Assessment',
                  desc: 'Enter your branch, semester, programming languages, and interests. Gemini analyzes strengths, weaknesses, missing competencies, and immediate improvement steps.',
                },
                {
                  num: '02.',
                  title: 'Personalized 30-Day Roadmap',
                  desc: 'Receive 30 structured daily modules spanning Beginner, Intermediate, and Advanced milestones with clear objectives, practical activities, and study tracking.',
                },
                {
                  num: '03.',
                  title: 'AI Technical Quiz Lab',
                  desc: 'Practice 5-question multiple-choice quizzes across DSA, DBMS, Operating Systems, Python, JavaScript, and more with instant post-submission scoring and explanations.',
                },
                {
                  num: '04.',
                  title: 'Career Path Recommendations',
                  desc: 'Match your technical foundation to roles including Full-Stack Developer, AI/ML Engineer, Data Scientist, Cloud Engineer, and Cybersecurity Analyst.',
                },
              ].map((item) => (
                <div
                  key={item.num}
                  className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 space-y-2.5"
                >
                  <p className="font-mono text-sm font-semibold text-blue-400">{item.num}</p>
                  <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works & Student-Only Security */}
        <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-20 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Start fresh in three simple steps
              </h2>
              <div className="space-y-4 pt-2">
                {[
                  'Register your personal student account with your college, branch, and semester.',
                  'Complete an AI Skill Assessment to benchmark your current readiness.',
                  'Generate your 30-day learning roadmap, take quizzes, and track real progress.',
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-sm sm:text-base text-slate-300">{step}</p>
                  </div>
                ))}
              </div>
            </div>

            <div
              id="privacy"
              className="lg:col-span-6 rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 sm:p-8 space-y-4"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-violet-400 shrink-0" />
                <h3 className="font-display text-xl font-semibold text-white">
                  Isolated Student-Only Data Protection
                </h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                SkillForge AI enforces strict Firebase Authentication and Cloud Firestore ownership rules. Every assessment, roadmap, quiz history, and progress record is scoped exclusively to your authenticated student ID.
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                <Lock className="h-4 w-4 text-slate-400 shrink-0" />
                <span>Private student accounts · Email verification · Server-side Gemini AI</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-8 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <span>SkillForge AI · Discover Your Skills. Build Your Future.</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hover:text-white transition-colors"
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="hover:text-white transition-colors"
            >
              Student Registration
            </button>
            <button
              type="button"
              onClick={() => onNavigate('forgot-password')}
              className="hover:text-white transition-colors"
            >
              Forgot Password
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
