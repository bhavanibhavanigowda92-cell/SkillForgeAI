export type PublicRoute = 'landing' | 'login' | 'register' | 'forgot-password';

export type ModuleId =
  | 'dashboard'
  | 'assessment'
  | 'roadmap'
  | 'quiz'
  | 'careers'
  | 'coding-mentor'
  | 'projects'
  | 'interview'
  | 'english-coach'
  | 'achievements'
  | 'progress'
  | 'profile';

export type KnowledgeLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface StudentProfile {
  uid: string;
  role: 'student';
  name: string;
  email: string;
  college: string;
  branch: string;
  semester: number;
  usn?: string;
  skills: string[];
  programmingLanguages: string[];
  interests: string;
  careerGoal: string;
  knowledgeLevel: KnowledgeLevel;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillStrength {
  skill: string;
  level: string;
  evidence: string;
}

export interface SkillWeakness {
  area: string;
  impact: string;
  recommendation: string;
}

export interface SkillGap {
  skill: string;
  priority: 'High' | 'Medium' | 'Low';
  reason: string;
  estimatedHours: number;
}

export interface SkillProficiency {
  domain: string;
  currentScore: number;
  targetScore: number;
}

export interface SkillAssessmentResult {
  id: string;
  uid: string;
  overallReadinessScore: number;
  readinessLabel: string;
  executiveSummary: string;
  strengths: SkillStrength[];
  weaknesses: SkillWeakness[];
  skillGaps: SkillGap[];
  recommendedTechnologies: string[];
  improvementSuggestions: string[];
  skillProficiencies: SkillProficiency[];
  immediateNextSteps: string[];
  createdAt?: unknown;
  createdAtIso?: string;
}

export type RoadmapLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LearningResource {
  title: string;
  type: string;
  query: string;
}

export interface RoadmapDay {
  day: number;
  level: RoadmapLevel;
  title: string;
  topic: string;
  learningObjective: string;
  activity: string;
  technologies: string[];
  resources: LearningResource[];
  estimatedMinutes: number;
  completed: boolean;
  completedAt?: string;
  notes?: string;
}

export interface RoadmapPlan {
  id: string;
  uid: string;
  roadmapTitle: string;
  overview: string;
  targetRole: string;
  dailyHours: number;
  completedCount: number;
  days: RoadmapDay[];
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso?: string;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GeneratedQuiz {
  id: string;
  quizTitle: string;
  subject: string;
  programmingLanguage: string;
  difficulty: RoadmapLevel;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  uid: string;
  quizTitle: string;
  subject: string;
  programmingLanguage: string;
  difficulty: RoadmapLevel;
  score: number;
  totalQuestions: number;
  percentage: number;
  answers: number[];
  questions: QuizQuestion[];
  createdAt?: unknown;
  completedAtIso?: string;
}

export interface StudentProgressRecord {
  id: string;
  uid: string;
  completedDays: number;
  totalDays: number;
  overallPercentage: number;
  studyMinutesLogged: number;
  quizzesCompleted: number;
  avgQuizScore: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CareerLearningStep {
  step: number;
  milestone: string;
  duration: string;
}

export interface CareerRecommendation {
  roleTitle: string;
  matchPercentage: number;
  fitRationale: string;
  dayToDay: string;
  requiredSkills: string[];
  missingSkills: string[];
  learningPath: CareerLearningStep[];
  entryRoles: string[];
}

export interface CareerRecommendationBatch {
  id: string;
  uid: string;
  recommendations: CareerRecommendation[];
  createdAt?: unknown;
  createdAtIso?: string;
}

// 1. AI Coding Mentor
export type CodingLanguage = 'C' | 'C++' | 'Java' | 'Python' | 'JavaScript';

export interface CodingErrorItem {
  line: number;
  severity: 'Error' | 'Warning' | 'Suggestion';
  issue: string;
  suggestion: string;
}

export interface LineExplanationItem {
  lineNumber: number;
  codeSnippet: string;
  explanation: string;
}

export interface BeginnerCodeExample {
  title: string;
  code: string;
  explanation: string;
}

export interface CodingSession {
  id: string;
  uid: string;
  language: CodingLanguage;
  code: string;
  goal: string;
  summary: string;
  timeComplexity: string;
  spaceComplexity: string;
  errorsFound: CodingErrorItem[];
  lineByLineExplanation: LineExplanationItem[];
  correctedCode: string;
  beginnerExample: BeginnerCodeExample;
  nextTips: string[];
  createdAt?: unknown;
  createdAtIso?: string;
}

// 2. AI Project Idea Generator
export type ProjectType = 'Mini-Project' | 'Major-Project';

export interface ProjectTableSchema {
  tableName: string;
  fields: string[];
  purpose: string;
}

export interface ProjectImplementationStep {
  step: number;
  title: string;
  description: string;
  duration: string;
}

export interface ProjectIdea {
  title: string;
  projectType: ProjectType;
  difficulty: RoadmapLevel;
  tagline: string;
  objectives: string[];
  technologies: string[];
  architectureOverview: string;
  databaseDesign: ProjectTableSchema[];
  implementationSteps: ProjectImplementationStep[];
  evaluationMetrics: string[];
}

export interface ProjectIdeaBatch {
  id: string;
  uid: string;
  projectType: ProjectType;
  domain: string;
  ideas: ProjectIdea[];
  createdAt?: unknown;
  createdAtIso?: string;
}

// 3. AI Mock Interview
export type InterviewType = 'Technical' | 'HR' | 'Mixed';

export interface InterviewQuestion {
  id: string;
  type: 'Technical' | 'HR';
  topic: string;
  question: string;
  hint: string;
}

export interface InterviewAnswerFeedback {
  questionId: string;
  type: 'Technical' | 'HR';
  topic: string;
  question: string;
  studentAnswer: string;
  score: number;
  feedback: string;
  strongPoints: string[];
  improvementTip: string;
  sampleStrongAnswer: string;
}

export interface MockInterviewSession {
  id: string;
  uid: string;
  targetRole: string;
  interviewType: InterviewType;
  difficulty: RoadmapLevel;
  overallScore: number;
  readinessLevel: string;
  summary: string;
  strengths: string[];
  weakAreas: string[];
  entries: InterviewAnswerFeedback[];
  createdAt?: unknown;
  createdAtIso?: string;
}

// 4. English Communication Coach
export type EnglishCoachMode = 'grammar' | 'daily' | 'interview';

export interface GrammarCorrectionItem {
  original: string;
  corrected: string;
  rule: string;
}

export interface VocabularyItem {
  word: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  tip: string;
}

export interface EnglishCoachSession {
  id: string;
  uid: string;
  mode: EnglishCoachMode;
  promptUsed: string;
  studentInput: string;
  score: number;
  summary: string;
  improvedText: string;
  corrections: GrammarCorrectionItem[];
  vocabulary: VocabularyItem[];
  suggestions: string[];
  createdAt?: unknown;
  createdAtIso?: string;
}

// 5. Skill Streak & Achievements
export interface ActivityCounts {
  assessments: number;
  roadmaps: number;
  roadmapDaysCompleted: number;
  quizzes: number;
  careers: number;
  codingReviews: number;
  projectIdeas: number;
  mockInterviews: number;
  englishPractices: number;
}

export interface StudentAchievementsRecord {
  id: string;
  uid: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  activeDates: string[];
  unlockedBadgeIds: string[];
  totalActivities: number;
  activityCounts: ActivityCounts;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ActivityEventType =
  | 'assessment'
  | 'roadmap'
  | 'roadmapDay'
  | 'quiz'
  | 'career'
  | 'codingReview'
  | 'projectIdeas'
  | 'mockInterview'
  | 'englishPractice';

