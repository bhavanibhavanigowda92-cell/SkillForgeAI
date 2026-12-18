import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ActivityCounts,
  ActivityEventType,
  CareerRecommendation,
  CareerRecommendationBatch,
  CodingSession,
  EnglishCoachSession,
  MockInterviewSession,
  ProjectIdeaBatch,
  QuizAttempt,
  RoadmapDay,
  RoadmapPlan,
  SkillAssessmentResult,
  StudentAchievementsRecord,
  StudentProfile,
  StudentProgressRecord,
} from '../types';
import {
  computeLiveStreak,
  countDistinctModules,
  EMPTY_ACTIVITY_COUNTS,
  evaluateUnlockedBadgeIds,
  getTodayDateKey,
} from '../data/achievements';

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function getStudentProfile(uid: string): Promise<StudentProfile | null> {
  const path = `students/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'students', uid));
    if (!snap.exists()) return null;
    return snap.data() as StudentProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createStudentProfile(
  uid: string,
  input: {
    name: string;
    email: string;
    college: string;
    branch: string;
    semester: number;
    usn?: string;
  }
): Promise<StudentProfile> {
  const path = `students/${uid}`;
  const cleanUsn = input.usn?.trim() ?? '';
  const payload: Record<string, unknown> = {
    uid,
    role: 'student',
    name: input.name.trim().slice(0, 100),
    email: input.email.trim().toLowerCase().slice(0, 160),
    college: input.college.trim().slice(0, 150),
    branch: input.branch.trim().slice(0, 100),
    semester: Math.min(8, Math.max(1, Math.round(input.semester))),
    skills: [],
    programmingLanguages: [],
    interests: '',
    careerGoal: '',
    knowledgeLevel: 'Beginner',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanUsn) {
    payload.usn = cleanUsn.slice(0, 40);
  }

  try {
    await setDoc(doc(db, 'students', uid), payload);
    const created = await getStudentProfile(uid);
    if (!created) {
      throw new Error('Profile created but could not be reloaded.');
    }
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudentProfile(
  uid: string,
  updates: {
    name: string;
    college: string;
    branch: string;
    semester: number;
    usn?: string;
    skills: string[];
    programmingLanguages: string[];
    interests: string;
    careerGoal: string;
    knowledgeLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  }
): Promise<void> {
  const path = `students/${uid}`;
  const payload: Record<string, unknown> = {
    name: updates.name.trim().slice(0, 100),
    college: updates.college.trim().slice(0, 150),
    branch: updates.branch.trim().slice(0, 100),
    semester: Math.min(8, Math.max(1, Math.round(updates.semester))),
    usn: (updates.usn ?? '').trim().slice(0, 40),
    skills: updates.skills.map((s) => s.trim()).filter(Boolean).slice(0, 40),
    programmingLanguages: updates.programmingLanguages
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 30),
    interests: updates.interests.trim().slice(0, 600),
    careerGoal: updates.careerGoal.trim().slice(0, 150),
    knowledgeLevel: updates.knowledgeLevel,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'students', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getLatestAssessment(uid: string): Promise<SkillAssessmentResult | null> {
  const path = `students/${uid}/assessments`;
  try {
    const q = query(
      collection(db, 'students', uid, 'assessments'),
      where('uid', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docs = snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as SkillAssessmentResult;
        return { ...data, createdAtIso: timestampToIso(data.createdAt) };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    return docs[0];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAssessment(
  uid: string,
  assessment: Omit<SkillAssessmentResult, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
): Promise<SkillAssessmentResult> {
  const id = `assess-${Date.now()}`;
  const path = `students/${uid}/assessments/${id}`;
  const docPayload = {
    id,
    uid,
    overallReadinessScore: Math.min(100, Math.max(0, Math.round(assessment.overallReadinessScore))),
    readinessLabel: assessment.readinessLabel.slice(0, 80),
    executiveSummary: assessment.executiveSummary.slice(0, 2000),
    strengths: (assessment.strengths || []).slice(0, 15),
    weaknesses: (assessment.weaknesses || []).slice(0, 15),
    skillGaps: (assessment.skillGaps || []).slice(0, 15),
    recommendedTechnologies: (assessment.recommendedTechnologies || []).slice(0, 20),
    improvementSuggestions: (assessment.improvementSuggestions || []).slice(0, 15),
    skillProficiencies: (assessment.skillProficiencies || []).slice(0, 10),
    immediateNextSteps: (assessment.immediateNextSteps || []).slice(0, 10),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'assessments', id), docPayload);
    return {
      ...docPayload,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getLatestRoadmap(uid: string): Promise<RoadmapPlan | null> {
  const path = `students/${uid}/roadmaps`;
  try {
    const q = query(
      collection(db, 'students', uid, 'roadmaps'),
      where('uid', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docs = snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as RoadmapPlan;
        return { ...data, createdAtIso: timestampToIso(data.createdAt) };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    return docs[0];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveNewRoadmap(
  uid: string,
  roadmap: Omit<RoadmapPlan, 'id' | 'uid' | 'completedCount' | 'createdAt' | 'updatedAt' | 'createdAtIso'>
): Promise<RoadmapPlan> {
  const id = `roadmap-${Date.now()}`;
  const path = `students/${uid}/roadmaps/${id}`;
  const days = (roadmap.days || []).slice(0, 30);
  const completedCount = days.filter((d) => d.completed).length;

  const docPayload = {
    id,
    uid,
    roadmapTitle: roadmap.roadmapTitle.slice(0, 200),
    overview: roadmap.overview.slice(0, 1500),
    targetRole: roadmap.targetRole.slice(0, 150),
    dailyHours: Math.min(12, Math.max(1, Math.round(roadmap.dailyHours || 2))),
    completedCount,
    days,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'roadmaps', id), docPayload);
    return {
      ...docPayload,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRoadmapDays(
  uid: string,
  roadmapId: string,
  days: RoadmapDay[]
): Promise<void> {
  const path = `students/${uid}/roadmaps/${roadmapId}`;
  const trimmedDays = days.slice(0, 30);
  const completedCount = trimmedDays.filter((d) => d.completed).length;
  try {
    await updateDoc(doc(db, 'students', uid, 'roadmaps', roadmapId), {
      days: trimmedDays,
      completedCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getQuizHistory(uid: string): Promise<QuizAttempt[]> {
  const path = `students/${uid}/quizzes`;
  try {
    const q = query(
      collection(db, 'students', uid, 'quizzes'),
      where('uid', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as QuizAttempt;
        return {
          ...data,
          completedAtIso: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => b.completedAtIso.localeCompare(a.completedAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveQuizAttempt(
  uid: string,
  attempt: Omit<QuizAttempt, 'id' | 'uid' | 'createdAt' | 'completedAtIso'>
): Promise<QuizAttempt> {
  const id = `quiz-${Date.now()}`;
  const path = `students/${uid}/quizzes/${id}`;
  const docPayload = {
    id,
    uid,
    quizTitle: attempt.quizTitle.slice(0, 200),
    subject: attempt.subject.slice(0, 120),
    programmingLanguage: attempt.programmingLanguage.slice(0, 80),
    difficulty: attempt.difficulty,
    score: Math.min(5, Math.max(0, Math.round(attempt.score))),
    totalQuestions: Math.min(5, Math.max(1, Math.round(attempt.totalQuestions))),
    percentage: Math.min(100, Math.max(0, Math.round(attempt.percentage))),
    answers: attempt.answers.slice(0, 10),
    questions: attempt.questions.slice(0, 10),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'quizzes', id), docPayload);
    return {
      ...docPayload,
      completedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getLatestCareerBatch(
  uid: string
): Promise<CareerRecommendationBatch | null> {
  const path = `students/${uid}/careers`;
  try {
    const q = query(
      collection(db, 'students', uid, 'careers'),
      where('uid', '==', uid),
      limit(15)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docs = snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as CareerRecommendationBatch;
        return { ...data, createdAtIso: timestampToIso(data.createdAt) };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    return docs[0];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCareerBatch(
  uid: string,
  recommendations: CareerRecommendation[]
): Promise<CareerRecommendationBatch> {
  const id = `career-${Date.now()}`;
  const path = `students/${uid}/careers/${id}`;
  const docPayload = {
    id,
    uid,
    recommendations: recommendations.slice(0, 10),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'careers', id), docPayload);
    return {
      ...docPayload,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncStudentProgressSummary(
  uid: string,
  summary: {
    completedDays: number;
    totalDays: number;
    overallPercentage: number;
    studyMinutesLogged: number;
    quizzesCompleted: number;
    avgQuizScore: number;
  }
): Promise<void> {
  const progressId = 'summary';
  const path = `students/${uid}/progress/${progressId}`;
  try {
    const ref = doc(db, 'students', uid, 'progress', progressId);
    const existing = await getDoc(ref);

    if (existing.exists()) {
      await updateDoc(ref, {
        completedDays: Math.min(30, Math.max(0, Math.round(summary.completedDays))),
        totalDays: Math.min(30, Math.max(0, Math.round(summary.totalDays))),
        overallPercentage: Math.min(100, Math.max(0, Math.round(summary.overallPercentage))),
        studyMinutesLogged: Math.max(0, Math.round(summary.studyMinutesLogged)),
        quizzesCompleted: Math.max(0, Math.round(summary.quizzesCompleted)),
        avgQuizScore: Math.min(100, Math.max(0, Math.round(summary.avgQuizScore))),
        updatedAt: serverTimestamp(),
      });
    } else {
      const payload: StudentProgressRecord = {
        id: progressId,
        uid,
        completedDays: Math.min(30, Math.max(0, Math.round(summary.completedDays))),
        totalDays: Math.min(30, Math.max(0, Math.round(summary.totalDays))),
        overallPercentage: Math.min(100, Math.max(0, Math.round(summary.overallPercentage))),
        studyMinutesLogged: Math.max(0, Math.round(summary.studyMinutesLogged)),
        quizzesCompleted: Math.max(0, Math.round(summary.quizzesCompleted)),
        avgQuizScore: Math.min(100, Math.max(0, Math.round(summary.avgQuizScore))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// 1. AI Coding Mentor History
export async function getCodingSessions(uid: string): Promise<CodingSession[]> {
  const path = `students/${uid}/codingSessions`;
  try {
    const q = query(
      collection(db, 'students', uid, 'codingSessions'),
      where('uid', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as CodingSession;
        return { ...data, createdAtIso: timestampToIso(data.createdAt) };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCodingSession(
  uid: string,
  session: Omit<CodingSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
): Promise<CodingSession> {
  const id = `code-${Date.now()}`;
  const path = `students/${uid}/codingSessions/${id}`;
  const docPayload = {
    id,
    uid,
    language: session.language,
    code: session.code.slice(0, 11800),
    goal: session.goal.slice(0, 380),
    summary: session.summary.slice(0, 1450),
    timeComplexity: session.timeComplexity.slice(0, 110),
    spaceComplexity: session.spaceComplexity.slice(0, 110),
    errorsFound: (session.errorsFound || []).slice(0, 20),
    lineByLineExplanation: (session.lineByLineExplanation || []).slice(0, 60),
    correctedCode: session.correctedCode.slice(0, 11800),
    beginnerExample: session.beginnerExample,
    nextTips: (session.nextTips || []).slice(0, 10),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'codingSessions', id), docPayload);
    return { ...docPayload, createdAtIso: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 2. AI Project Idea Batches
export async function getProjectIdeaBatches(uid: string): Promise<ProjectIdeaBatch[]> {
  const path = `students/${uid}/projects`;
  try {
    const q = query(
      collection(db, 'students', uid, 'projects'),
      where('uid', '==', uid),
      limit(15)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as ProjectIdeaBatch;
        return { ...data, createdAtIso: timestampToIso(data.createdAt) };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProjectIdeaBatch(
  uid: string,
  batch: Omit<ProjectIdeaBatch, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
): Promise<ProjectIdeaBatch> {
  const id = `proj-${Date.now()}`;
  const path = `students/${uid}/projects/${id}`;
  const docPayload = {
    id,
    uid,
    projectType: batch.projectType,
    domain: batch.domain.slice(0, 140),
    ideas: (batch.ideas || []).slice(0, 5),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'projects', id), docPayload);
    return { ...docPayload, createdAtIso: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 3. AI Mock Interview Sessions
export async function getMockInterviews(uid: string): Promise<MockInterviewSession[]> {
  const path = `students/${uid}/interviews`;
  try {
    const q = query(
      collection(db, 'students', uid, 'interviews'),
      where('uid', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as MockInterviewSession;
        return { ...data, createdAtIso: timestampToIso(data.createdAt) };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMockInterview(
  uid: string,
  interview: Omit<MockInterviewSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
): Promise<MockInterviewSession> {
  const id = `int-${Date.now()}`;
  const path = `students/${uid}/interviews/${id}`;
  const docPayload = {
    id,
    uid,
    targetRole: interview.targetRole.slice(0, 140),
    interviewType: interview.interviewType,
    difficulty: interview.difficulty,
    overallScore: Math.min(100, Math.max(0, Math.round(interview.overallScore))),
    readinessLevel: interview.readinessLevel.slice(0, 75),
    summary: interview.summary.slice(0, 1450),
    strengths: (interview.strengths || []).slice(0, 10),
    weakAreas: (interview.weakAreas || []).slice(0, 10),
    entries: (interview.entries || []).slice(0, 8),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'interviews', id), docPayload);
    return { ...docPayload, createdAtIso: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 4. English Communication Coach Sessions
export async function getEnglishSessions(uid: string): Promise<EnglishCoachSession[]> {
  const path = `students/${uid}/englishSessions`;
  try {
    const q = query(
      collection(db, 'students', uid, 'englishSessions'),
      where('uid', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data() as EnglishCoachSession;
        return { ...data, createdAtIso: timestampToIso(data.createdAt) };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveEnglishSession(
  uid: string,
  session: Omit<EnglishCoachSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>
): Promise<EnglishCoachSession> {
  const id = `eng-${Date.now()}`;
  const path = `students/${uid}/englishSessions/${id}`;
  const docPayload = {
    id,
    uid,
    mode: session.mode,
    promptUsed: session.promptUsed.slice(0, 580),
    studentInput: session.studentInput.slice(0, 3900),
    score: Math.min(100, Math.max(0, Math.round(session.score))),
    summary: session.summary.slice(0, 1450),
    improvedText: session.improvedText.slice(0, 3900),
    corrections: (session.corrections || []).slice(0, 20),
    vocabulary: (session.vocabulary || []).slice(0, 12),
    suggestions: (session.suggestions || []).slice(0, 12),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', uid, 'englishSessions', id), docPayload);
    return { ...docPayload, createdAtIso: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 5. Skill Streak & Achievements Tracker
export async function getStudentAchievements(uid: string): Promise<StudentAchievementsRecord | null> {
  const path = `students/${uid}/achievements/tracker`;
  try {
    const snap = await getDoc(doc(db, 'students', uid, 'achievements', 'tracker'));
    if (!snap.exists()) return null;
    const data = snap.data() as StudentAchievementsRecord;
    const { currentStreak, longestStreak } = computeLiveStreak(data.activeDates || []);
    return {
      ...data,
      currentStreak,
      longestStreak: Math.max(data.longestStreak || 0, longestStreak),
      activityCounts: {
        ...EMPTY_ACTIVITY_COUNTS,
        ...(data.activityCounts || {}),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function recordLearningActivity(
  uid: string,
  eventType: ActivityEventType,
  contextStats?: {
    completedRoadmapDays?: number;
    bestQuizScore?: number;
    bestInterviewScore?: number;
  }
): Promise<StudentAchievementsRecord> {
  const path = `students/${uid}/achievements/tracker`;
  try {
    const ref = doc(db, 'students', uid, 'achievements', 'tracker');
    const existingSnap = await getDoc(ref);
    const today = getTodayDateKey();

    const prevData = existingSnap.exists() ? (existingSnap.data() as StudentAchievementsRecord) : null;
    const prevCounts: ActivityCounts = {
      ...EMPTY_ACTIVITY_COUNTS,
      ...(prevData?.activityCounts || {}),
    };

    const nextCounts: ActivityCounts = { ...prevCounts };
    switch (eventType) {
      case 'assessment':
        nextCounts.assessments += 1;
        break;
      case 'roadmap':
        nextCounts.roadmaps += 1;
        break;
      case 'roadmapDay':
        nextCounts.roadmapDaysCompleted += 1;
        break;
      case 'quiz':
        nextCounts.quizzes += 1;
        break;
      case 'career':
        nextCounts.careers += 1;
        break;
      case 'codingReview':
        nextCounts.codingReviews += 1;
        break;
      case 'projectIdeas':
        nextCounts.projectIdeas += 1;
        break;
      case 'mockInterview':
        nextCounts.mockInterviews += 1;
        break;
      case 'englishPractice':
        nextCounts.englishPractices += 1;
        break;
    }

    const activeSet = new Set(prevData?.activeDates || []);
    activeSet.add(today);
    const nextActiveDates = Array.from(activeSet).sort().slice(-365);

    const { currentStreak, longestStreak } = computeLiveStreak(nextActiveDates);
    const finalLongest = Math.max(prevData?.longestStreak || 0, longestStreak);
    const totalActivities = (prevData?.totalActivities || 0) + 1;

    const unlockedBadgeIds = evaluateUnlockedBadgeIds(prevData?.unlockedBadgeIds || [], {
      currentStreak,
      longestStreak: finalLongest,
      totalActivities,
      counts: nextCounts,
      completedRoadmapDays: Math.max(
        nextCounts.roadmapDaysCompleted,
        contextStats?.completedRoadmapDays ?? 0
      ),
      bestQuizScore: contextStats?.bestQuizScore ?? 0,
      bestInterviewScore: contextStats?.bestInterviewScore ?? 0,
      distinctModulesUsed: countDistinctModules(nextCounts),
    });

    if (existingSnap.exists()) {
      const updatePayload = {
        currentStreak,
        longestStreak: finalLongest,
        lastActiveDate: today,
        activeDates: nextActiveDates,
        unlockedBadgeIds,
        totalActivities,
        activityCounts: nextCounts,
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, updatePayload);
      return {
        id: 'tracker',
        uid,
        ...updatePayload,
      };
    } else {
      const createPayload: StudentAchievementsRecord = {
        id: 'tracker',
        uid,
        currentStreak,
        longestStreak: finalLongest,
        lastActiveDate: today,
        activeDates: nextActiveDates,
        unlockedBadgeIds,
        totalActivities,
        activityCounts: nextCounts,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, createPayload);
      return createPayload;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

