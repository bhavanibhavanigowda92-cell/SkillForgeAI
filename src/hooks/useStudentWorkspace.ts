import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getCodingSessions,
  getEnglishSessions,
  getLatestAssessment,
  getLatestCareerBatch,
  getLatestRoadmap,
  getMockInterviews,
  getProjectIdeaBatches,
  getQuizHistory,
  getStudentAchievements,
  recordLearningActivity,
  saveAssessment,
  saveCareerBatch,
  saveCodingSession,
  saveEnglishSession,
  saveMockInterview,
  saveNewRoadmap,
  saveProjectIdeaBatch,
  saveQuizAttempt,
  syncStudentProgressSummary,
  updateRoadmapDays,
} from '../services/firestoreService';
import { createEmptyAchievementsRecord } from '../data/achievements';
import type {
  ActivityEventType,
  CareerRecommendation,
  CareerRecommendationBatch,
  CodingSession,
  EnglishCoachSession,
  MockInterviewSession,
  ProjectIdeaBatch,
  QuizAttempt,
  RoadmapLevel,
  RoadmapPlan,
  SkillAssessmentResult,
  StudentAchievementsRecord,
  StudentProfile,
} from '../types';

export function useStudentWorkspace(uid: string | null, profile: StudentProfile | null) {
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [assessment, setAssessmentState] = useState<SkillAssessmentResult | null>(null);
  const [roadmap, setRoadmapState] = useState<RoadmapPlan | null>(null);
  const [quizHistory, setQuizHistoryState] = useState<QuizAttempt[]>([]);
  const [careerBatch, setCareerBatchState] = useState<CareerRecommendationBatch | null>(null);

  const [codingSessions, setCodingSessionsState] = useState<CodingSession[]>([]);
  const [projectBatches, setProjectBatchesState] = useState<ProjectIdeaBatch[]>([]);
  const [interviews, setInterviewsState] = useState<MockInterviewSession[]>([]);
  const [englishSessions, setEnglishSessionsState] = useState<EnglishCoachSession[]>([]);
  const [achievements, setAchievementsState] = useState<StudentAchievementsRecord | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    if (!uid || !profile) {
      setAssessmentState(null);
      setRoadmapState(null);
      setQuizHistoryState([]);
      setCareerBatchState(null);
      setCodingSessionsState([]);
      setProjectBatchesState([]);
      setInterviewsState([]);
      setEnglishSessionsState([]);
      setAchievementsState(null);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const [
        latestAssess,
        latestMap,
        quizzes,
        latestCareers,
        coding,
        projects,
        mockInts,
        english,
        achRecord,
      ] = await Promise.all([
        getLatestAssessment(uid),
        getLatestRoadmap(uid),
        getQuizHistory(uid),
        getLatestCareerBatch(uid),
        getCodingSessions(uid),
        getProjectIdeaBatches(uid),
        getMockInterviews(uid),
        getEnglishSessions(uid),
        getStudentAchievements(uid),
      ]);
      setAssessmentState(latestAssess);
      setRoadmapState(latestMap);
      setQuizHistoryState(quizzes);
      setCareerBatchState(latestCareers);
      setCodingSessionsState(coding);
      setProjectBatchesState(projects);
      setInterviewsState(mockInts);
      setEnglishSessionsState(english);
      setAchievementsState(achRecord || createEmptyAchievementsRecord(uid));
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load your saved progress from Firestore.'
      );
    } finally {
      setLoading(false);
    }
  }, [uid, profile]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const computeProgressSnapshot = useCallback(
    (nextRoadmap: RoadmapPlan | null, nextQuizzes: QuizAttempt[]) => {
      const days = nextRoadmap?.days ?? [];
      const totalDays = days.length;
      const completedDays = days.filter((d) => d.completed).length;
      const overallPercentage = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
      const studyMinutesLogged = days
        .filter((d) => d.completed)
        .reduce((acc, d) => acc + (d.estimatedMinutes || 60), 0);
      const quizzesCompleted = nextQuizzes.length;
      const avgQuizScore =
        quizzesCompleted > 0
          ? Math.round(
              nextQuizzes.reduce((acc, q) => acc + q.percentage, 0) / quizzesCompleted
            )
          : 0;
      return {
        completedDays,
        totalDays,
        overallPercentage,
        studyMinutesLogged,
        quizzesCompleted,
        avgQuizScore,
      };
    },
    []
  );

  const trackActivity = useCallback(
    async (
      eventType: ActivityEventType,
      overrides?: {
        completedRoadmapDays?: number;
        bestQuizScore?: number;
        bestInterviewScore?: number;
      }
    ) => {
      if (!uid) return;
      try {
        const bestQuiz = Math.max(
          overrides?.bestQuizScore ?? 0,
          ...quizHistory.map((q) => q.percentage),
          0
        );
        const bestInterview = Math.max(
          overrides?.bestInterviewScore ?? 0,
          ...interviews.map((i) => i.overallScore),
          0
        );
        const completedDays = Math.max(
          overrides?.completedRoadmapDays ?? 0,
          roadmap ? roadmap.days.filter((d) => d.completed).length : 0
        );
        const updated = await recordLearningActivity(uid, eventType, {
          completedRoadmapDays: completedDays,
          bestQuizScore: bestQuiz,
          bestInterviewScore: bestInterview,
        });
        setAchievementsState(updated);
      } catch {
        // Non-fatal streak update so primary action result is never lost
      }
    },
    [uid, quizHistory, interviews, roadmap]
  );

  const persistAssessment = useCallback(
    async (
      payload: Omit<SkillAssessmentResult, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
    ) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveAssessment(uid, payload);
      setAssessmentState(saved);
      await trackActivity('assessment');
      return saved;
    },
    [uid, trackActivity]
  );

  const persistNewRoadmap = useCallback(
    async (
      payload: Omit<
        RoadmapPlan,
        'id' | 'uid' | 'completedCount' | 'createdAt' | 'updatedAt' | 'createdAtIso'
      >
    ) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveNewRoadmap(uid, payload);
      setRoadmapState(saved);
      const snap = computeProgressSnapshot(saved, quizHistory);
      await syncStudentProgressSummary(uid, snap);
      await trackActivity('roadmap', { completedRoadmapDays: snap.completedDays });
      return saved;
    },
    [uid, quizHistory, computeProgressSnapshot, trackActivity]
  );

  const toggleDayCompletion = useCallback(
    async (dayNumber: number) => {
      if (!uid || !roadmap) return;
      let becameCompleted = false;
      const nextDays = roadmap.days.map((d) => {
        if (d.day !== dayNumber) return d;
        const nextCompleted = !d.completed;
        becameCompleted = nextCompleted;
        return {
          ...d,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : '',
        };
      });
      const completedCount = nextDays.filter((d) => d.completed).length;
      const optimistic: RoadmapPlan = {
        ...roadmap,
        days: nextDays,
        completedCount,
      };
      setRoadmapState(optimistic);

      await updateRoadmapDays(uid, roadmap.id, nextDays);
      const snap = computeProgressSnapshot(optimistic, quizHistory);
      await syncStudentProgressSummary(uid, snap);
      if (becameCompleted) {
        await trackActivity('roadmapDay', { completedRoadmapDays: completedCount });
      }
    },
    [uid, roadmap, quizHistory, computeProgressSnapshot, trackActivity]
  );

  const saveDayNote = useCallback(
    async (dayNumber: number, note: string) => {
      if (!uid || !roadmap) return;
      const nextDays = roadmap.days.map((d) =>
        d.day === dayNumber ? { ...d, notes: note.slice(0, 1000) } : d
      );
      setRoadmapState({ ...roadmap, days: nextDays });
      await updateRoadmapDays(uid, roadmap.id, nextDays);
    },
    [uid, roadmap]
  );

  const persistQuizAttempt = useCallback(
    async (attempt: Omit<QuizAttempt, 'id' | 'uid' | 'createdAt' | 'completedAtIso'>) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveQuizAttempt(uid, attempt);
      const nextHistory = [saved, ...quizHistory].slice(0, 30);
      setQuizHistoryState(nextHistory);
      const snap = computeProgressSnapshot(roadmap, nextHistory);
      await syncStudentProgressSummary(uid, snap);
      await trackActivity('quiz', { bestQuizScore: saved.percentage });
      return saved;
    },
    [uid, quizHistory, roadmap, computeProgressSnapshot, trackActivity]
  );

  const persistCareers = useCallback(
    async (recommendations: CareerRecommendation[]) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveCareerBatch(uid, recommendations);
      setCareerBatchState(saved);
      await trackActivity('career');
      return saved;
    },
    [uid, trackActivity]
  );

  const persistCodingSession = useCallback(
    async (session: Omit<CodingSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveCodingSession(uid, session);
      setCodingSessionsState((prev) => [saved, ...prev].slice(0, 20));
      await trackActivity('codingReview');
      return saved;
    },
    [uid, trackActivity]
  );

  const persistProjectBatch = useCallback(
    async (batch: Omit<ProjectIdeaBatch, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveProjectIdeaBatch(uid, batch);
      setProjectBatchesState((prev) => [saved, ...prev].slice(0, 15));
      await trackActivity('projectIdeas');
      return saved;
    },
    [uid, trackActivity]
  );

  const persistMockInterview = useCallback(
    async (interview: Omit<MockInterviewSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveMockInterview(uid, interview);
      setInterviewsState((prev) => [saved, ...prev].slice(0, 25));
      await trackActivity('mockInterview', { bestInterviewScore: saved.overallScore });
      return saved;
    },
    [uid, trackActivity]
  );

  const persistEnglishSession = useCallback(
    async (session: Omit<EnglishCoachSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>) => {
      if (!uid) throw new Error('Authentication required.');
      const saved = await saveEnglishSession(uid, session);
      setEnglishSessionsState((prev) => [saved, ...prev].slice(0, 25));
      await trackActivity('englishPractice');
      return saved;
    },
    [uid, trackActivity]
  );

  const metrics = useMemo(() => {
    const days = roadmap?.days ?? [];
    const totalDays = days.length;
    const completedDays = days.filter((d) => d.completed).length;
    const overallCompletionPct = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

    const getPhaseStat = (level: RoadmapLevel) => {
      const subset = days.filter((d) => d.level === level);
      const done = subset.filter((d) => d.completed).length;
      return {
        level,
        total: subset.length,
        completed: done,
        pct: subset.length > 0 ? Math.round((done / subset.length) * 100) : 0,
      };
    };

    const phaseStats = {
      Beginner: getPhaseStat('Beginner'),
      Intermediate: getPhaseStat('Intermediate'),
      Advanced: getPhaseStat('Advanced'),
    };

    const totalQuizzes = quizHistory.length;
    const avgQuizScore =
      totalQuizzes > 0
        ? Math.round(quizHistory.reduce((acc, q) => acc + q.percentage, 0) / totalQuizzes)
        : 0;

    const uncompleted = days.filter((d) => !d.completed).slice(0, 4);
    const lastCompleted = [...days].reverse().find((d) => d.completed);
    const todaysTasks = lastCompleted ? [lastCompleted, ...uncompleted].slice(0, 5) : uncompleted;

    const totalStudyMinutesDone = days
      .filter((d) => d.completed)
      .reduce((acc, d) => acc + (d.estimatedMinutes || 60), 0);

    const avgInterviewScore =
      interviews.length > 0
        ? Math.round(interviews.reduce((acc, i) => acc + i.overallScore, 0) / interviews.length)
        : 0;

    return {
      totalDays,
      completedDays,
      overallCompletionPct,
      phaseStats,
      totalQuizzes,
      avgQuizScore,
      avgInterviewScore,
      currentStreak: achievements?.currentStreak ?? 0,
      unlockedBadgesCount: achievements?.unlockedBadgeIds.length ?? 0,
      todaysTasks,
      totalStudyMinutesDone,
    };
  }, [roadmap, quizHistory, interviews, achievements]);

  return {
    loading,
    loadError,
    reloadWorkspace: loadWorkspaceData,
    assessment,
    roadmap,
    quizHistory,
    careers: careerBatch?.recommendations ?? [],
    careersGeneratedAt: careerBatch?.createdAtIso ?? null,
    codingSessions,
    projectBatches,
    interviews,
    englishSessions,
    achievements: achievements || (uid ? createEmptyAchievementsRecord(uid) : null),
    metrics,
    persistAssessment,
    persistNewRoadmap,
    toggleDayCompletion,
    saveDayNote,
    persistQuizAttempt,
    persistCareers,
    persistCodingSession,
    persistProjectBatch,
    persistMockInterview,
    persistEnglishSession,
  };
}

