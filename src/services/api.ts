import { auth } from '../firebase';
import type {
  CareerRecommendation,
  CodingLanguage,
  CodingSession,
  EnglishCoachMode,
  EnglishCoachSession,
  GeneratedQuiz,
  InterviewAnswerFeedback,
  InterviewQuestion,
  InterviewType,
  KnowledgeLevel,
  MockInterviewSession,
  ProjectIdeaBatch,
  ProjectType,
  RoadmapDay,
  RoadmapLevel,
  RoadmapPlan,
  SkillAssessmentResult,
  StudentProfile,
  VocabularyItem,
} from '../types';

export type GeneratedRoadmapPayload = Omit<
  RoadmapPlan,
  'id' | 'uid' | 'completedCount' | 'createdAt' | 'updatedAt' | 'createdAtIso'
>;

export interface RoadmapStreamChunk {
  tier: RoadmapLevel;
  roadmapTitle?: string;
  overview?: string;
  days: RoadmapDay[];
}

async function postAuthorizedJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to access SkillForge AI features.');
  }
  const token = await user.getIdToken();

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof payload?.error === 'string' && payload.error
        ? payload.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export async function runSkillAssessment(params: {
  branch: string;
  semester: number;
  skills: string[];
  programmingLanguages: string[];
  interests: string;
  careerGoal: string;
  knowledgeLevel: KnowledgeLevel;
}): Promise<Omit<SkillAssessmentResult, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>> {
  const data = await postAuthorizedJson<{
    assessment: Omit<SkillAssessmentResult, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>;
  }>('/api/ai/assess', params);
  return data.assessment;
}

export async function generateLearningRoadmap(params: {
  profile: StudentProfile;
  dailyHours: number;
  targetRoleOverride?: string;
  focusGaps?: string[];
}): Promise<GeneratedRoadmapPayload> {
  const data = await postAuthorizedJson<{
    roadmap: GeneratedRoadmapPayload;
  }>('/api/ai/roadmap', {
    branch: params.profile.branch,
    semester: params.profile.semester,
    skills: params.profile.skills,
    programmingLanguages: params.profile.programmingLanguages,
    careerGoal: params.targetRoleOverride || params.profile.careerGoal,
    dailyHours: params.dailyHours,
    focusGaps: params.focusGaps || [],
  });
  return data.roadmap;
}

export async function generateLearningRoadmapStream(params: {
  profile: StudentProfile;
  dailyHours: number;
  targetRoleOverride?: string;
  focusGaps?: string[];
  onChunk?: (chunk: RoadmapStreamChunk) => void;
}): Promise<GeneratedRoadmapPayload> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to access SkillForge AI features.');
  }
  const token = await user.getIdToken();

  const response = await fetch('/api/ai/roadmap/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      branch: params.profile.branch,
      semester: params.profile.semester,
      skills: params.profile.skills,
      programmingLanguages: params.profile.programmingLanguages,
      careerGoal: params.targetRoleOverride || params.profile.careerGoal,
      dailyHours: params.dailyHours,
      focusGaps: params.focusGaps || [],
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message =
      typeof payload?.error === 'string' && payload.error
        ? payload.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  if (!response.body) {
    return generateLearningRoadmap(params);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalRoadmap: GeneratedRoadmapPayload | null = null;
  let assembledTitle = `30-Day ${params.targetRoleOverride || params.profile.careerGoal} Roadmap`;
  let assembledOverview = '';
  const collectedDays: RoadmapDay[] = [];

  const processFrame = (rawFrame: string) => {
    const lines = rawFrame.split(/\r?\n/);
    let eventType = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawJson = dataLines.join('\n');
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawJson) as Record<string, unknown>;
    } catch {
      return;
    }

    if (eventType === 'chunk') {
      const chunk = parsed as unknown as RoadmapStreamChunk;
      if (chunk.roadmapTitle) assembledTitle = chunk.roadmapTitle;
      if (chunk.overview) assembledOverview = chunk.overview;
      if (Array.isArray(chunk.days)) {
        collectedDays.push(...chunk.days);
      }
      params.onChunk?.(chunk);
    } else if (eventType === 'complete') {
      finalRoadmap = parsed.roadmap as GeneratedRoadmapPayload;
    } else if (eventType === 'error') {
      const msg =
        typeof parsed.error === 'string' && parsed.error
          ? parsed.error
          : 'Failed to generate 30-day roadmap.';
      throw new Error(msg);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (value) {
      buffer += decoder.decode(value, { stream: !done });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? '';
      for (const frame of frames) {
        if (frame.trim()) processFrame(frame);
      }
    }
    if (done) {
      if (buffer.trim()) {
        processFrame(buffer);
      }
      break;
    }
  }

  if (finalRoadmap) {
    return finalRoadmap;
  }

  if (collectedDays.length > 0) {
    return {
      roadmapTitle: assembledTitle,
      overview:
        assembledOverview ||
        `A structured 30-day engineering plan tailored for ${
          params.targetRoleOverride || params.profile.careerGoal
        }.`,
      targetRole: params.targetRoleOverride || params.profile.careerGoal,
      dailyHours: params.dailyHours,
      days: [...collectedDays].sort((a, b) => a.day - b.day),
    };
  }

  throw new Error('Roadmap stream ended before any learning days were received.');
}

export async function generateQuiz(params: {
  subject: string;
  programmingLanguage: string;
  difficulty: RoadmapLevel;
  focusArea?: string;
}): Promise<GeneratedQuiz> {
  const data = await postAuthorizedJson<{ quiz: GeneratedQuiz }>('/api/ai/quiz', params);
  return data.quiz;
}

export async function fetchCareerRecommendations(params: {
  profile: StudentProfile;
  customPreference?: string;
}): Promise<CareerRecommendation[]> {
  const data = await postAuthorizedJson<{ recommendations: CareerRecommendation[] }>(
    '/api/ai/careers',
    {
      branch: params.profile.branch,
      semester: params.profile.semester,
      skills: params.profile.skills,
      programmingLanguages: params.profile.programmingLanguages,
      interests: params.profile.interests,
      careerGoal: params.profile.careerGoal,
      customPreference: params.customPreference || '',
    }
  );
  return data.recommendations;
}

export async function runCodingMentor(params: {
  language: CodingLanguage;
  code: string;
  goal?: string;
}): Promise<Omit<CodingSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>> {
  const data = await postAuthorizedJson<{
    analysis: Omit<CodingSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>;
  }>('/api/ai/coding-mentor', params);
  return data.analysis;
}

export async function generateProjectIdeas(params: {
  profile: StudentProfile;
  projectType: ProjectType;
  domain: string;
  teamSize: number;
}): Promise<Omit<ProjectIdeaBatch, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>> {
  const data = await postAuthorizedJson<{
    batch: Omit<ProjectIdeaBatch, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>;
  }>('/api/ai/projects', {
    branch: params.profile.branch,
    semester: params.profile.semester,
    skills: params.profile.skills,
    programmingLanguages: params.profile.programmingLanguages,
    projectType: params.projectType,
    domain: params.domain,
    teamSize: params.teamSize,
  });
  return data.batch;
}

export async function generateInterviewQuestions(params: {
  profile: StudentProfile;
  targetRole: string;
  interviewType: InterviewType;
  difficulty: RoadmapLevel;
}): Promise<InterviewQuestion[]> {
  const data = await postAuthorizedJson<{ questions: InterviewQuestion[] }>(
    '/api/ai/interview/questions',
    {
      branch: params.profile.branch,
      skills: params.profile.skills,
      programmingLanguages: params.profile.programmingLanguages,
      targetRole: params.targetRole,
      interviewType: params.interviewType,
      difficulty: params.difficulty,
    }
  );
  return data.questions;
}

export async function evaluateMockInterview(params: {
  targetRole: string;
  interviewType: InterviewType;
  difficulty: RoadmapLevel;
  entries: Array<Pick<InterviewAnswerFeedback, 'questionId' | 'type' | 'topic' | 'question' | 'studentAnswer'>>;
}): Promise<Omit<MockInterviewSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>> {
  const data = await postAuthorizedJson<{
    evaluation: Omit<MockInterviewSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>;
  }>('/api/ai/interview/evaluate', params);
  return data.evaluation;
}

export interface DailyEnglishChallenge {
  dailyPrompt: string;
  focusSkill: string;
  vocabulary: VocabularyItem[];
  miniTask: string;
}

export async function fetchDailyEnglishChallenge(
  profile: StudentProfile
): Promise<DailyEnglishChallenge> {
  const data = await postAuthorizedJson<{ challenge: DailyEnglishChallenge }>(
    '/api/ai/english-coach',
    {
      mode: 'daily',
      branch: profile.branch,
      careerGoal: profile.careerGoal || 'Software Engineer',
    }
  );
  return data.challenge;
}

export async function evaluateEnglishPractice(params: {
  profile: StudentProfile;
  mode: EnglishCoachMode;
  promptUsed: string;
  studentInput: string;
}): Promise<Omit<EnglishCoachSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>> {
  const data = await postAuthorizedJson<{
    session: Omit<EnglishCoachSession, 'id' | 'uid' | 'createdAt' | 'createdAtIso'>;
  }>('/api/ai/english-coach', {
    mode: params.mode,
    promptUsed: params.promptUsed,
    studentInput: params.studentInput,
    branch: params.profile.branch,
    careerGoal: params.profile.careerGoal || 'Software Engineer',
  });
  return data.session;
}

