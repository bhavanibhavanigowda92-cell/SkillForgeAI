import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AchievementsView } from './components/AchievementsView';
import { AuthPages } from './components/AuthPages';
import { CareerView } from './components/CareerView';
import { CodingMentorView } from './components/CodingMentorView';
import { DashboardView } from './components/DashboardView';
import { EnglishCoachView } from './components/EnglishCoachView';
import { LandingPage } from './components/LandingPage';
import { MockInterviewView } from './components/MockInterviewView';
import { ProfileView } from './components/ProfileView';
import { ProgressTrackerView } from './components/ProgressTrackerView';
import { ProjectIdeaView } from './components/ProjectIdeaView';
import { QuizView } from './components/QuizView';
import { RoadmapView } from './components/RoadmapView';
import { Sidebar } from './components/Sidebar';
import { SkillAssessmentView } from './components/SkillAssessmentView';
import { TopBar } from './components/TopBar';
import { useAuth } from './context/AuthContext';
import { ENGINEERING_BRANCHES } from './data/constants';
import { useStudentWorkspace } from './hooks/useStudentWorkspace';
import type { ModuleId, PublicRoute } from './types';

function CompleteProfileGate() {
  const { user, completeMissingProfile, logoutStudent } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState(ENGINEERING_BRANCHES[0]);
  const [semester, setSemester] = useState(1);
  const [usn, setUsn] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (name.trim().length < 2 || college.trim().length < 2) {
      setErrorMsg('Please enter your full name and college name.');
      return;
    }
    setSaving(true);
    try {
      await completeMissingProfile({
        name: name.trim(),
        college: college.trim(),
        branch,
        semester,
        usn: usn.trim() || undefined,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070D1D] text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-xl bg-[#0D152B] border border-slate-800 p-6 space-y-5">
        <div className="space-y-1">
          <h1 className="font-display text-xl font-bold text-white">Complete Student Profile</h1>
          <p className="text-xs text-slate-400">
            Finish setting up your engineering profile for {user?.email} to open your dashboard.
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="cg-name" className="block text-xs font-medium text-slate-300 mb-1">
              Full Name
            </label>
            <input
              id="cg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="cg-college" className="block text-xs font-medium text-slate-300 mb-1">
              College Name
            </label>
            <input
              id="cg-college"
              type="text"
              required
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cg-branch" className="block text-xs font-medium text-slate-300 mb-1">
                Branch
              </label>
              <select
                id="cg-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white"
              >
                {ENGINEERING_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cg-sem" className="block text-xs font-medium text-slate-300 mb-1">
                Semester
              </label>
              <select
                id="cg-sem"
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white"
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
            <label htmlFor="cg-usn" className="block text-xs font-medium text-slate-300 mb-1">
              Student USN (Optional)
            </label>
            <input
              id="cg-usn"
              type="text"
              value={usn}
              onChange={(e) => setUsn(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => logoutStudent()}
              className="text-xs text-slate-400 hover:text-white"
            >
              Sign Out
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600"
            >
              {saving ? 'Saving...' : 'Continue to Dashboard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AuthenticatedWorkspace() {
  const {
    user,
    profile,
    emailVerified,
    logoutStudent,
    resendVerificationEmail,
    refreshVerificationStatus,
    saveStudentProfile,
  } = useAuth();

  const workspace = useStudentWorkspace(user?.uid ?? null, profile);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingCareerRole, setPendingCareerRole] = useState<string | null>(null);

  if (!profile) {
    return <CompleteProfileGate />;
  }

  const handleBuildRoadmapForCareer = (roleTitle: string) => {
    setPendingCareerRole(roleTitle);
    setActiveModule('roadmap');
  };

  const getPrimaryTopBarAction = (): { label: string; action: () => void } => {
    switch (activeModule) {
      case 'assessment':
        return { label: 'Student Profile', action: () => setActiveModule('profile') };
      case 'roadmap':
        return { label: 'Run Assessment', action: () => setActiveModule('assessment') };
      case 'coding-mentor':
        return { label: 'Take Quiz', action: () => setActiveModule('quiz') };
      case 'projects':
        return { label: 'Coding Mentor', action: () => setActiveModule('coding-mentor') };
      case 'interview':
        return { label: 'English Coach', action: () => setActiveModule('english-coach') };
      case 'english-coach':
        return { label: 'Mock Interview', action: () => setActiveModule('interview') };
      case 'achievements':
        return { label: 'Open Roadmap', action: () => setActiveModule('roadmap') };
      case 'quiz':
        return { label: 'View Progress', action: () => setActiveModule('progress') };
      case 'careers':
        return { label: 'Open Roadmap', action: () => setActiveModule('roadmap') };
      case 'progress':
        return { label: 'Streaks & Badges', action: () => setActiveModule('achievements') };
      case 'profile':
        return { label: 'Back to Dashboard', action: () => setActiveModule('dashboard') };
      case 'dashboard':
      default:
        return { label: 'AI Skill Assessment', action: () => setActiveModule('assessment') };
    }
  };

  const primaryAction = getPrimaryTopBarAction();

  return (
    <div className="min-h-screen bg-[#070D1D] text-slate-100 flex">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        profile={profile}
        overallCompletionPct={workspace.metrics.overallCompletionPct}
        onLogout={() => logoutStudent()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeModule={activeModule}
          profile={profile}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={primaryAction.action}
          primaryActionLabel={primaryAction.label}
        />

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="max-w-7xl mx-auto">
            {workspace.loadError && (
              <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200 flex items-center justify-between gap-4">
                <span>{workspace.loadError}</span>
                <button
                  type="button"
                  onClick={() => workspace.reloadWorkspace()}
                  className="text-xs font-semibold underline shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {workspace.loading ? (
              <div className="rounded-xl bg-[#0D152B] border border-slate-800/90 p-12 text-center space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto" />
                <p className="text-sm text-slate-300">Loading your personal workspace...</p>
              </div>
            ) : (
              <>
                {activeModule === 'dashboard' && (
                  <DashboardView
                    profile={profile}
                    emailVerified={emailVerified}
                    onResendVerification={resendVerificationEmail}
                    onRefreshVerification={refreshVerificationStatus}
                    assessment={workspace.assessment}
                    roadmap={workspace.roadmap}
                    quizHistory={workspace.quizHistory}
                    careers={workspace.careers}
                    metrics={workspace.metrics}
                    onNavigate={setActiveModule}
                    onToggleTask={workspace.toggleDayCompletion}
                  />
                )}

                {activeModule === 'assessment' && (
                  <SkillAssessmentView
                    profile={profile}
                    assessment={workspace.assessment}
                    onUpdateProfile={saveStudentProfile}
                    onSaveAssessment={workspace.persistAssessment}
                    onNavigate={setActiveModule}
                  />
                )}

                {activeModule === 'roadmap' && (
                  <RoadmapView
                    profile={profile}
                    assessment={workspace.assessment}
                    roadmap={workspace.roadmap}
                    pendingCareerRole={pendingCareerRole}
                    onClearPendingCareerRole={() => setPendingCareerRole(null)}
                    onSaveRoadmap={workspace.persistNewRoadmap}
                    onToggleDay={workspace.toggleDayCompletion}
                    onUpdateNote={workspace.saveDayNote}
                  />
                )}

                {activeModule === 'quiz' && (
                  <QuizView
                    quizHistory={workspace.quizHistory}
                    onRecordAttempt={workspace.persistQuizAttempt}
                  />
                )}

                {activeModule === 'careers' && (
                  <CareerView
                    profile={profile}
                    careers={workspace.careers}
                    careersGeneratedAt={workspace.careersGeneratedAt}
                    onSaveCareers={workspace.persistCareers}
                    onBuildRoadmapForCareer={handleBuildRoadmapForCareer}
                  />
                )}

                {activeModule === 'coding-mentor' && (
                  <CodingMentorView
                    sessions={workspace.codingSessions}
                    onSaveSession={workspace.persistCodingSession}
                  />
                )}

                {activeModule === 'projects' && (
                  <ProjectIdeaView
                    profile={profile}
                    batches={workspace.projectBatches}
                    onSaveBatch={workspace.persistProjectBatch}
                  />
                )}

                {activeModule === 'interview' && (
                  <MockInterviewView
                    profile={profile}
                    interviews={workspace.interviews}
                    onSaveInterview={workspace.persistMockInterview}
                  />
                )}

                {activeModule === 'english-coach' && (
                  <EnglishCoachView
                    profile={profile}
                    sessions={workspace.englishSessions}
                    onSaveSession={workspace.persistEnglishSession}
                  />
                )}

                {activeModule === 'achievements' && (
                  <AchievementsView
                    achievements={workspace.achievements}
                    roadmap={workspace.roadmap}
                    quizHistory={workspace.quizHistory}
                    interviews={workspace.interviews}
                    onNavigate={setActiveModule}
                  />
                )}

                {activeModule === 'progress' && (
                  <ProgressTrackerView
                    profile={profile}
                    assessment={workspace.assessment}
                    roadmap={workspace.roadmap}
                    quizHistory={workspace.quizHistory}
                    careers={workspace.careers}
                    metrics={workspace.metrics}
                    onToggleDay={workspace.toggleDayCompletion}
                    onNavigate={setActiveModule}
                  />
                )}

                {activeModule === 'profile' && (
                  <ProfileView
                    profile={profile}
                    emailVerified={emailVerified}
                    onSaveProfile={saveStudentProfile}
                    onResendVerification={resendVerificationEmail}
                    onRefreshVerification={refreshVerificationStatus}
                    onLogout={() => logoutStudent()}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { user, authReady, profileLoading } = useAuth();
  const [publicRoute, setPublicRoute] = useState<PublicRoute>('landing');

  if (!authReady || (user && profileLoading)) {
    return (
      <div className="min-h-screen bg-[#070D1D] text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto" />
          <p className="text-sm text-slate-300">Verifying student session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (publicRoute === 'landing') {
      return <LandingPage onNavigate={setPublicRoute} />;
    }
    return <AuthPages route={publicRoute} onNavigate={setPublicRoute} />;
  }

  return <AuthenticatedWorkspace />;
}
