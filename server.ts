import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseProjectId = fs.existsSync(firebaseConfigPath)
  ? (JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as { projectId?: string }).projectId || ''
  : '';

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Cache Google public certs for Firebase ID token signature verification
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new HttpError(401, 'Unable to verify authentication session.');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

function decodeBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64');
}

async function verifyFirebaseBearerToken(req: express.Request): Promise<string> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new HttpError(401, 'Student authentication required.');
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new HttpError(401, 'Invalid authentication token format.');
  }

  let header: { alg?: string; kid?: string };
  let payload: { aud?: string; iss?: string; exp?: number; sub?: string };
  try {
    header = JSON.parse(decodeBase64Url(parts[0]).toString('utf-8'));
    payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf-8'));
  } catch {
    throw new HttpError(401, 'Malformed authentication token.');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new HttpError(401, 'Unsupported authentication token signature.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new HttpError(401, 'Authentication session expired. Please sign in again.');
  }
  if (firebaseProjectId) {
    if (
      payload.aud !== firebaseProjectId ||
      payload.iss !== `https://securetoken.google.com/${firebaseProjectId}`
    ) {
      throw new HttpError(401, 'Authentication token does not match this project.');
    }
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new HttpError(401, 'Invalid student identifier in token.');
  }

  const certs = await getFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new HttpError(401, 'Unknown signing key for authentication token.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${parts[0]}.${parts[1]}`);
  const signatureValid = verifier.verify(cert, decodeBase64Url(parts[2]));
  if (!signatureValid) {
    throw new HttpError(401, 'Invalid authentication token signature.');
  }

  return payload.sub;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new HttpError(
      503,
      'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const FAST_ROADMAP_MODEL = 'gemini-3.5-flash-lite';

async function generateStructuredJson<T>(params: {
  prompt: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  thinkingLevel?: ThinkingLevel;
  model?: string;
}): Promise<T> {
  const ai = getGeminiClient();
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: params.model ?? MODEL_NAME,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          thinkingConfig: {
            thinkingLevel: params.thinkingLevel ?? ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty response received from Gemini.');
      }

      return JSON.parse(rawText) as T;
    } catch (err: unknown) {
      lastError = err;
      if (err instanceof HttpError) {
        throw err;
      }
      const message = err instanceof Error ? err.message : String(err);
      const isTransient =
        message.includes('503') ||
        message.includes('UNAVAILABLE') ||
        message.includes('ETIMEDOUT') ||
        message.includes('ECONNRESET');

      if (isTransient && attempt < maxAttempts) {
        await sleep(500 * Math.pow(2, attempt - 1));
        continue;
      }
      break;
    }
  }

  const msg = lastError instanceof Error ? lastError.message : String(lastError);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    throw new HttpError(
      403,
      'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    throw new HttpError(
      429,
      'Gemini API rate limit or quota reached. Please wait a moment and try again.'
    );
  }
  throw new HttpError(502, `AI generation failed: ${msg}`);
}

function sanitizeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
  });
});

// Require authenticated Firebase Student ID token on all AI routes
const requireStudentAuth: express.RequestHandler = async (req, res, next) => {
  try {
    await verifyFirebaseBearerToken(req);
    next();
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 401;
    const message = err instanceof Error ? err.message : 'Unauthorized.';
    res.status(status).json({ error: message });
  }
};

// 1. AI Skill Assessment
app.post('/api/ai/assess', requireStudentAuth, async (req, res) => {
  try {
    const branch = sanitizeString(req.body?.branch);
    const semester = Number(req.body?.semester);
    const skills = sanitizeStringArray(req.body?.skills);
    const programmingLanguages = sanitizeStringArray(req.body?.programmingLanguages);
    const interests = sanitizeString(req.body?.interests);
    const careerGoal = sanitizeString(req.body?.careerGoal);
    const knowledgeLevel = sanitizeString(req.body?.knowledgeLevel, 'Beginner');

    if (!branch) {
      return res.status(400).json({ error: 'Please select your engineering branch.' });
    }
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      return res.status(400).json({ error: 'Semester must be between 1 and 8.' });
    }
    if (skills.length === 0 && programmingLanguages.length === 0) {
      return res
        .status(400)
        .json({ error: 'Please select at least one technical skill or programming language.' });
    }
    if (!interests || interests.length < 3) {
      return res.status(400).json({ error: 'Please describe your technical interests.' });
    }
    if (!careerGoal || careerGoal.length < 3) {
      return res.status(400).json({ error: 'Please enter your target career goal.' });
    }

    const prompt = `Analyze this engineering student's technical profile and perform an honest, constructive skill gap analysis:
- Engineering Branch: ${branch}
- Current Semester: ${semester} of 8
- Current Knowledge Level: ${knowledgeLevel}
- Programming Languages: ${programmingLanguages.length ? programmingLanguages.join(', ') : 'None specified'}
- Technical Skills: ${skills.length ? skills.join(', ') : 'None specified'}
- Interests: ${interests}
- Target Career Goal: ${careerGoal}

Provide:
1. Strengths analysis
2. Weaknesses analysis
3. Missing skills (skillGaps with priority and hours)
4. Recommended technologies to learn next
5. Personalized improvement suggestions
6. 5 competency domains with current vs target scores (0-100)
7. 3 immediate next steps for this week`;

    const assessment = await generateStructuredJson({
      prompt,
      systemInstruction:
        'You are a senior engineering mentor and technical career advisor. Provide accurate, actionable, realistic skill gap analysis for university engineering students. Keep descriptions concise and concrete.',
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallReadinessScore: { type: Type.INTEGER },
          readinessLabel: { type: Type.STRING },
          executiveSummary: { type: Type.STRING },
          strengths: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                level: { type: Type.STRING },
                evidence: { type: Type.STRING },
              },
              required: ['skill', 'level', 'evidence'],
            },
          },
          weaknesses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                area: { type: Type.STRING },
                impact: { type: Type.STRING },
                recommendation: { type: Type.STRING },
              },
              required: ['area', 'impact', 'recommendation'],
            },
          },
          skillGaps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                priority: { type: Type.STRING },
                reason: { type: Type.STRING },
                estimatedHours: { type: Type.INTEGER },
              },
              required: ['skill', 'priority', 'reason', 'estimatedHours'],
            },
          },
          recommendedTechnologies: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          improvementSuggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          skillProficiencies: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                domain: { type: Type.STRING },
                currentScore: { type: Type.INTEGER },
                targetScore: { type: Type.INTEGER },
              },
              required: ['domain', 'currentScore', 'targetScore'],
            },
          },
          immediateNextSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'overallReadinessScore',
          'readinessLabel',
          'executiveSummary',
          'strengths',
          'weaknesses',
          'skillGaps',
          'recommendedTechnologies',
          'improvementSuggestions',
          'skillProficiencies',
          'immediateNextSteps',
        ],
      },
    });

    res.json({ assessment });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

type RoadmapTierLevel = 'Beginner' | 'Intermediate' | 'Advanced';

interface RawRoadmapDay {
  day: number;
  title: string;
  topic: string;
  learningObjective: string;
  activity: string;
  technologies: string[];
  resources: Array<{ title: string; type: string; query: string }>;
  estimatedMinutes: number;
}

interface NormalizedRoadmapDay extends RawRoadmapDay {
  level: RoadmapTierLevel;
  completed: boolean;
  notes: string;
}

interface RoadmapTierChunkPayload {
  tier: RoadmapTierLevel;
  roadmapTitle?: string;
  overview?: string;
  days: NormalizedRoadmapDay[];
}

const ROADMAP_DAY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    day: { type: Type.INTEGER },
    title: { type: Type.STRING },
    topic: { type: Type.STRING },
    learningObjective: { type: Type.STRING },
    activity: { type: Type.STRING },
    technologies: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    resources: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          type: { type: Type.STRING },
          query: { type: Type.STRING },
        },
        required: ['title', 'type', 'query'],
      },
    },
    estimatedMinutes: { type: Type.INTEGER },
  },
  required: [
    'day',
    'title',
    'topic',
    'learningObjective',
    'activity',
    'technologies',
    'resources',
    'estimatedMinutes',
  ],
};

function normalizeTierDays(
  rawDays: RawRoadmapDay[],
  startDay: number,
  endDay: number,
  level: RoadmapTierLevel,
  dailyHours: number
): NormalizedRoadmapDay[] {
  const expectedCount = endDay - startDay + 1;
  const sorted = [...(rawDays || [])]
    .sort((a, b) => (Number(a.day) || 0) - (Number(b.day) || 0))
    .slice(0, expectedCount);

  return sorted.map((item, idx) => {
    const dayNum = startDay + idx;
    const title = sanitizeString(item.title, `Day ${dayNum} Practice`);
    const topic = sanitizeString(item.topic, title);
    const activity = sanitizeString(item.activity, `Complete hands-on lab for ${topic}.`);
    const learningObjective = sanitizeString(item.learningObjective, activity);
    return {
      day: dayNum,
      level,
      title,
      topic,
      learningObjective,
      activity,
      technologies: sanitizeStringArray(item.technologies).slice(0, 3),
      resources: (item.resources || []).slice(0, 2).map((r) => ({
        title: sanitizeString(r.title, `${topic} Guide`),
        type: sanitizeString(r.type, 'Article'),
        query: sanitizeString(r.query, `${topic} tutorial`),
      })),
      estimatedMinutes: Math.max(30, Math.min(480, Number(item.estimatedMinutes) || dailyHours * 60)),
      completed: false,
      notes: '',
    };
  });
}

async function generateRoadmapInParallel(
  params: {
    branch: string;
    semester: number;
    skills: string[];
    programmingLanguages: string[];
    careerGoal: string;
    dailyHours: number;
    focusGaps: string[];
  },
  onTierReady?: (chunk: RoadmapTierChunkPayload) => void
) {
  const { branch, semester, skills, programmingLanguages, careerGoal, dailyHours, focusGaps } =
    params;

  const studentSummary = `Branch: ${branch}, Semester: ${semester || 1}
Languages: ${programmingLanguages.length ? programmingLanguages.join(', ') : 'Core fundamentals'}
Skills: ${skills.length ? skills.join(', ') : 'Foundational engineering'}
Target Role: ${careerGoal}
Priority Skill Gaps: ${focusGaps.length ? focusGaps.join(', ') : 'Industry readiness skills'}
Daily Study Budget: ${dailyHours} hours (${dailyHours * 60} mins/day)`;

  const tiers: Array<{
    tier: RoadmapTierLevel;
    startDay: number;
    endDay: number;
    focusHint: string;
    includeMeta: boolean;
  }> = [
    {
      tier: 'Beginner',
      startDay: 1,
      endDay: 10,
      focusHint: 'Foundations, core tooling, syntax/concepts, and initial mini-exercises.',
      includeMeta: true,
    },
    {
      tier: 'Intermediate',
      startDay: 11,
      endDay: 20,
      focusHint: 'Applied engineering patterns, APIs/architecture, testing, and integration tasks.',
      includeMeta: false,
    },
    {
      tier: 'Advanced',
      startDay: 21,
      endDay: 30,
      focusHint: 'Capstone project build, performance/security hardening, deployment, and interview prep.',
      includeMeta: false,
    },
  ];

  const tierResults = await Promise.all(
    tiers.map(async ({ tier, startDay, endDay, focusHint, includeMeta }) => {
      const prompt = `${includeMeta ? 'Create a concise roadmapTitle, 2-sentence overview, and' : 'Create'} Days ${startDay} to ${endDay} (${tier} phase) of a 30-day learning roadmap for this engineering student:
${studentSummary}

Phase Focus (${tier}): ${focusHint}
Rules:
- Return exactly 10 days numbered sequentially from day ${startDay} to day ${endDay}.
- Keep learningObjective to 1 crisp sentence and activity to 1-2 concrete sentences.
- Provide 2-3 technologies and 1-2 focused search queries per day.`;

      const schema = includeMeta
        ? {
            type: Type.OBJECT,
            properties: {
              roadmapTitle: { type: Type.STRING },
              overview: { type: Type.STRING },
              days: { type: Type.ARRAY, items: ROADMAP_DAY_SCHEMA },
            },
            required: ['roadmapTitle', 'overview', 'days'],
          }
        : {
            type: Type.OBJECT,
            properties: {
              days: { type: Type.ARRAY, items: ROADMAP_DAY_SCHEMA },
            },
            required: ['days'],
          };

      const raw = await generateStructuredJson<{
        roadmapTitle?: string;
        overview?: string;
        days: RawRoadmapDay[];
      }>({
        model: FAST_ROADMAP_MODEL,
        prompt,
        systemInstruction: `You are a curriculum architect. Output exactly 10 concise, practical daily entries (days ${startDay}-${endDay}) in valid JSON.`,
        thinkingLevel: ThinkingLevel.MINIMAL,
        responseSchema: schema,
      });

      const normalizedDays = normalizeTierDays(raw.days || [], startDay, endDay, tier, dailyHours);
      const chunk: RoadmapTierChunkPayload = {
        tier,
        roadmapTitle: includeMeta
          ? sanitizeString(raw.roadmapTitle, `30-Day ${careerGoal} Roadmap`).slice(0, 190)
          : undefined,
        overview: includeMeta
          ? sanitizeString(
              raw.overview,
              `A structured 30-day engineering plan tailored for ${careerGoal}.`
            ).slice(0, 1400)
          : undefined,
        days: normalizedDays,
      };

      onTierReady?.(chunk);
      return chunk;
    })
  );

  const beginnerChunk = tierResults.find((t) => t.tier === 'Beginner');
  const allDays = tierResults
    .flatMap((t) => t.days)
    .sort((a, b) => a.day - b.day)
    .slice(0, 30);

  return {
    roadmapTitle: (beginnerChunk?.roadmapTitle || `30-Day ${careerGoal} Roadmap`).slice(0, 190),
    overview: (
      beginnerChunk?.overview ||
      `A structured 30-day engineering plan tailored for ${careerGoal}.`
    ).slice(0, 1400),
    targetRole: careerGoal.slice(0, 140),
    dailyHours,
    days: allDays,
  };
}

function parseRoadmapRequestBody(req: express.Request) {
  const branch = sanitizeString(req.body?.branch);
  const semester = Number(req.body?.semester);
  const skills = sanitizeStringArray(req.body?.skills);
  const programmingLanguages = sanitizeStringArray(req.body?.programmingLanguages);
  const careerGoal = sanitizeString(req.body?.careerGoal);
  const dailyHours = Math.min(8, Math.max(1, Number(req.body?.dailyHours) || 2));
  const focusGaps = sanitizeStringArray(req.body?.focusGaps);

  if (!branch || !careerGoal) {
    throw new HttpError(400, 'Branch and target career goal are required to generate a roadmap.');
  }

  return {
    branch,
    semester,
    skills,
    programmingLanguages,
    careerGoal,
    dailyHours,
    focusGaps,
  };
}

// 2. Personalized 30-Day Learning Roadmap (Parallel 3-tier fast generation)
app.post('/api/ai/roadmap', requireStudentAuth, async (req, res) => {
  try {
    const params = parseRoadmapRequestBody(req);
    const roadmap = await generateRoadmapInParallel(params);
    res.json({ roadmap });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

// 2b. Progressive SSE Streaming 30-Day Roadmap Endpoint
app.post('/api/ai/roadmap/stream', requireStudentAuth, async (req, res) => {
  let params: ReturnType<typeof parseRoadmapRequestBody>;
  try {
    params = parseRoadmapRequestBody(req);
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 400;
    const message = err instanceof Error ? err.message : 'Invalid roadmap request.';
    return res.status(status).json({ error: message });
  }

  let closed = false;
  req.on('close', () => {
    closed = true;
  });

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (event: string, data: unknown) => {
    if (closed || res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const roadmap = await generateRoadmapInParallel(params, (chunk) => {
      sendEvent('chunk', chunk);
    });
    sendEvent('complete', { roadmap });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate 30-day roadmap.';
    sendEvent('error', { error: message });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

// 3. AI Quiz Generator (5 MCQs)
app.post('/api/ai/quiz', requireStudentAuth, async (req, res) => {
  try {
    const subject = sanitizeString(req.body?.subject);
    const programmingLanguage = sanitizeString(req.body?.programmingLanguage, 'General');
    const difficulty = sanitizeString(req.body?.difficulty, 'Intermediate');
    const focusArea = sanitizeString(req.body?.focusArea);

    if (!subject || subject.length < 2) {
      return res
        .status(400)
        .json({ error: 'Please select or enter an engineering subject.' });
    }
    if (!['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
      return res
        .status(400)
        .json({ error: 'Difficulty must be Beginner, Intermediate, or Advanced.' });
    }

    const prompt = `Generate a rigorous 5-question multiple-choice technical quiz for an engineering student:
- Subject: ${subject}
- Programming Language Context: ${programmingLanguage}
- Difficulty Level: ${difficulty}
${focusArea ? `- Specific Focus: ${focusArea}` : ''}

Requirements:
- Exactly 5 distinct questions testing conceptual understanding, debugging, complexity, or practical engineering application.
- Each question must have exactly 4 plausible options, 1 unambiguously correct answer index (0 to 3), and a clear technical explanation.`;

    const quiz = await generateStructuredJson<{
      quizTitle: string;
      questions: Array<{
        id: string;
        topic: string;
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
    }>({
      prompt,
      systemInstruction:
        'You are an engineering professor and technical interviewer. Write rigorous, unambiguous 4-option multiple-choice questions with educational explanations.',
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          quizTitle: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                topic: { type: Type.STRING },
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['id', 'topic', 'question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['quizTitle', 'questions'],
      },
    });

    const normalizedQuestions = (quiz.questions || []).slice(0, 5).map((q, index) => ({
      id: q.id || `q-${index + 1}`,
      topic: q.topic || subject,
      question: q.question,
      options: (q.options || []).slice(0, 4),
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
      explanation: q.explanation,
    }));

    res.json({
      quiz: {
        id: `quiz-${Date.now()}`,
        quizTitle: quiz.quizTitle || `${subject} (${programmingLanguage} · ${difficulty})`,
        subject,
        programmingLanguage,
        difficulty,
        questions: normalizedQuestions,
      },
    });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

// 4. Career Recommendations
app.post('/api/ai/careers', requireStudentAuth, async (req, res) => {
  try {
    const branch = sanitizeString(req.body?.branch);
    const semester = Number(req.body?.semester);
    const skills = sanitizeStringArray(req.body?.skills);
    const programmingLanguages = sanitizeStringArray(req.body?.programmingLanguages);
    const interests = sanitizeString(req.body?.interests);
    const careerGoal = sanitizeString(req.body?.careerGoal);
    const customPreference = sanitizeString(req.body?.customPreference);

    if (!branch) {
      return res.status(400).json({ error: 'Branch is required for career recommendations.' });
    }
    if (skills.length === 0 && programmingLanguages.length === 0 && !interests) {
      return res.status(400).json({
        error: 'Please add skills, programming languages, or interests first so Gemini can recommend careers.',
      });
    }

    const prompt = `Recommend 4 well-suited technology career paths (such as Full Stack Developer, AI/ML Engineer, Data Scientist, Cybersecurity Analyst, Cloud Engineer, Mobile App Developer, or Embedded Systems Engineer) for this engineering student:
- Branch: ${branch}, Semester: ${semester || 1}
- Programming Languages: ${programmingLanguages.length ? programmingLanguages.join(', ') : 'None listed yet'}
- Technical Skills: ${skills.length ? skills.join(', ') : 'None listed yet'}
- Interests: ${interests || 'Open to engineering innovation'}
- Stated Goal: ${careerGoal || 'Exploring technology career paths'}
${customPreference ? `- Additional Preference: ${customPreference}` : ''}

For each career, clearly explain the required skills, compare which skills the student already has vs needs to learn, and outline a realistic 4-step learning path.`;

    const result = await generateStructuredJson<{
      recommendations: Array<{
        roleTitle: string;
        matchPercentage: number;
        fitRationale: string;
        dayToDay: string;
        requiredSkills: string[];
        missingSkills: string[];
        learningPath: Array<{ step: number; milestone: string; duration: string }>;
        entryRoles: string[];
      }>;
    }>({
      prompt,
      systemInstruction:
        'You are an engineering career counselor with deep knowledge of modern software, AI, data, cybersecurity, cloud, mobile, and core engineering hiring markets.',
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                roleTitle: { type: Type.STRING },
                matchPercentage: { type: Type.INTEGER },
                fitRationale: { type: Type.STRING },
                dayToDay: { type: Type.STRING },
                requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                learningPath: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      step: { type: Type.INTEGER },
                      milestone: { type: Type.STRING },
                      duration: { type: Type.STRING },
                    },
                    required: ['step', 'milestone', 'duration'],
                  },
                },
                entryRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'roleTitle',
                'matchPercentage',
                'fitRationale',
                'dayToDay',
                'requiredSkills',
                'missingSkills',
                'learningPath',
                'entryRoles',
              ],
            },
          },
        },
        required: ['recommendations'],
      },
    });

    res.json({ recommendations: result.recommendations || [] });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

// 5. AI Coding Mentor (C, C++, Java, Python, JavaScript)
app.post('/api/ai/coding-mentor', requireStudentAuth, async (req, res) => {
  try {
    const language = sanitizeString(req.body?.language);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const goal = sanitizeString(req.body?.goal, 'Explain the code, find any bugs, and suggest improvements.');

    if (!['C', 'C++', 'Java', 'Python', 'JavaScript'].includes(language)) {
      return res.status(400).json({ error: 'Please select C, C++, Java, Python, or JavaScript.' });
    }
    if (!code || code.length < 3) {
      return res.status(400).json({ error: 'Please paste your code snippet to analyze.' });
    }
    if (code.length > 11500) {
      return res.status(400).json({ error: 'Code snippet is too long (maximum 11,500 characters).' });
    }

    const numberedCode = code
      .split(/\r?\n/)
      .slice(0, 120)
      .map((line: string, i: number) => `${i + 1}: ${line}`)
      .join('\n');

    const prompt = `Act as a friendly senior programming mentor for an engineering student.
Language: ${language}
Student Goal: ${goal}

Code (with line numbers):
\`\`\`${language.toLowerCase()}
${numberedCode}
\`\`\`

Provide:
1. A clear summary of what this code does (or tries to do).
2. Estimated timeComplexity and spaceComplexity (Big-O notation with brief reason).
3. errorsFound: identify any syntax errors, logic bugs, edge-case issues, or style improvements (line number, severity: "Error" | "Warning" | "Suggestion", issue, suggestion). Return empty array if none.
4. lineByLineExplanation: explain each meaningful line sequentially (lineNumber, codeSnippet, explanation).
5. correctedCode: clean, working, well-commented corrected version in ${language}.
6. beginnerExample: a short beginner-friendly example demonstrating the key concept used here (title, code, explanation).
7. nextTips: 2-4 practical tips to strengthen mastery of this topic.`;

    const analysis = await generateStructuredJson<{
      summary: string;
      timeComplexity: string;
      spaceComplexity: string;
      errorsFound: Array<{ line: number; severity: string; issue: string; suggestion: string }>;
      lineByLineExplanation: Array<{ lineNumber: number; codeSnippet: string; explanation: string }>;
      correctedCode: string;
      beginnerExample: { title: string; code: string; explanation: string };
      nextTips: string[];
    }>({
      prompt,
      systemInstruction:
        'You are a patient computer science professor and coding mentor. Be precise with line numbers, syntax, and bug detection. Keep explanations clear for engineering students.',
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          timeComplexity: { type: Type.STRING },
          spaceComplexity: { type: Type.STRING },
          errorsFound: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                line: { type: Type.INTEGER },
                severity: { type: Type.STRING },
                issue: { type: Type.STRING },
                suggestion: { type: Type.STRING },
              },
              required: ['line', 'severity', 'issue', 'suggestion'],
            },
          },
          lineByLineExplanation: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                lineNumber: { type: Type.INTEGER },
                codeSnippet: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['lineNumber', 'codeSnippet', 'explanation'],
            },
          },
          correctedCode: { type: Type.STRING },
          beginnerExample: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              code: { type: Type.STRING },
              explanation: { type: Type.STRING },
            },
            required: ['title', 'code', 'explanation'],
          },
          nextTips: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'summary',
          'timeComplexity',
          'spaceComplexity',
          'errorsFound',
          'lineByLineExplanation',
          'correctedCode',
          'beginnerExample',
          'nextTips',
        ],
      },
    });

    res.json({
      analysis: {
        language,
        code: code.slice(0, 11800),
        goal: goal.slice(0, 380),
        summary: sanitizeString(analysis.summary).slice(0, 1450),
        timeComplexity: sanitizeString(analysis.timeComplexity, 'O(n)').slice(0, 110),
        spaceComplexity: sanitizeString(analysis.spaceComplexity, 'O(1)').slice(0, 110),
        errorsFound: (analysis.errorsFound || []).slice(0, 20).map((e) => ({
          line: Math.max(1, Number(e.line) || 1),
          severity:
            e.severity === 'Error' || e.severity === 'Warning' || e.severity === 'Suggestion'
              ? e.severity
              : 'Suggestion',
          issue: sanitizeString(e.issue),
          suggestion: sanitizeString(e.suggestion),
        })),
        lineByLineExplanation: (analysis.lineByLineExplanation || []).slice(0, 60).map((l) => ({
          lineNumber: Math.max(1, Number(l.lineNumber) || 1),
          codeSnippet: sanitizeString(l.codeSnippet),
          explanation: sanitizeString(l.explanation),
        })),
        correctedCode: sanitizeString(analysis.correctedCode, code).slice(0, 11800),
        beginnerExample: {
          title: sanitizeString(analysis.beginnerExample?.title, 'Core Concept Example'),
          code: sanitizeString(analysis.beginnerExample?.code),
          explanation: sanitizeString(analysis.beginnerExample?.explanation),
        },
        nextTips: sanitizeStringArray(analysis.nextTips).slice(0, 8),
      },
    });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

// 6. AI Project Idea Generator (Mini-Project & Major-Project)
app.post('/api/ai/projects', requireStudentAuth, async (req, res) => {
  try {
    const branch = sanitizeString(req.body?.branch);
    const semester = Number(req.body?.semester) || 4;
    const skills = sanitizeStringArray(req.body?.skills);
    const programmingLanguages = sanitizeStringArray(req.body?.programmingLanguages);
    const projectType = sanitizeString(req.body?.projectType);
    const domain = sanitizeString(req.body?.domain, 'Full-Stack Web & AI');
    const teamSize = Math.min(6, Math.max(1, Number(req.body?.teamSize) || 2));

    if (!branch) {
      return res.status(400).json({ error: 'Engineering branch is required.' });
    }
    if (projectType !== 'Mini-Project' && projectType !== 'Major-Project') {
      return res.status(400).json({ error: 'Select either Mini-Project or Major-Project.' });
    }

    const prompt = `Generate 3 innovative, realistic, resume-worthy engineering ${projectType} ideas:
- Branch: ${branch} (Semester ${semester})
- Project Type: ${projectType} (${projectType === 'Mini-Project' ? '4-6 week scope' : '12-16 week capstone scope'})
- Preferred Domain: ${domain}
- Team Size: ${teamSize} student(s)
- Known Languages: ${programmingLanguages.length ? programmingLanguages.join(', ') : 'General programming'}
- Technical Skills: ${skills.length ? skills.join(', ') : 'Core engineering fundamentals'}

For each idea provide:
- title, projectType ("${projectType}"), difficulty ("Beginner"|"Intermediate"|"Advanced"), tagline
- objectives (3-4 clear project objectives)
- technologies (recommended tech stack, 4-8 items)
- architectureOverview (clear explanation of system architecture and data flow)
- databaseDesign (3-4 collections/tables with tableName, fields array, and purpose)
- implementationSteps (4-5 milestone steps with step, title, description, duration)
- evaluationMetrics (2-4 measurable criteria for grading/demo)`;

    const result = await generateStructuredJson<{
      ideas: Array<{
        title: string;
        projectType: string;
        difficulty: string;
        tagline: string;
        objectives: string[];
        technologies: string[];
        architectureOverview: string;
        databaseDesign: Array<{ tableName: string; fields: string[]; purpose: string }>;
        implementationSteps: Array<{
          step: number;
          title: string;
          description: string;
          duration: string;
        }>;
        evaluationMetrics: string[];
      }>;
    }>({
      prompt,
      systemInstruction:
        'You are an engineering project guide and software architect. Generate original, practical, college-demonstrable project ideas with clean database schemas and realistic implementation timelines.',
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ideas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                projectType: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                tagline: { type: Type.STRING },
                objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                architectureOverview: { type: Type.STRING },
                databaseDesign: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      tableName: { type: Type.STRING },
                      fields: { type: Type.ARRAY, items: { type: Type.STRING } },
                      purpose: { type: Type.STRING },
                    },
                    required: ['tableName', 'fields', 'purpose'],
                  },
                },
                implementationSteps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      step: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      duration: { type: Type.STRING },
                    },
                    required: ['step', 'title', 'description', 'duration'],
                  },
                },
                evaluationMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'title',
                'projectType',
                'difficulty',
                'tagline',
                'objectives',
                'technologies',
                'architectureOverview',
                'databaseDesign',
                'implementationSteps',
                'evaluationMetrics',
              ],
            },
          },
        },
        required: ['ideas'],
      },
    });

    const normalizedIdeas = (result.ideas || []).slice(0, 3).map((idea) => ({
      title: sanitizeString(idea.title),
      projectType,
      difficulty:
        idea.difficulty === 'Beginner' ||
        idea.difficulty === 'Intermediate' ||
        idea.difficulty === 'Advanced'
          ? idea.difficulty
          : 'Intermediate',
      tagline: sanitizeString(idea.tagline),
      objectives: sanitizeStringArray(idea.objectives).slice(0, 5),
      technologies: sanitizeStringArray(idea.technologies).slice(0, 10),
      architectureOverview: sanitizeString(idea.architectureOverview),
      databaseDesign: (idea.databaseDesign || []).slice(0, 6).map((t) => ({
        tableName: sanitizeString(t.tableName),
        fields: sanitizeStringArray(t.fields).slice(0, 10),
        purpose: sanitizeString(t.purpose),
      })),
      implementationSteps: (idea.implementationSteps || []).slice(0, 7).map((s, idx) => ({
        step: idx + 1,
        title: sanitizeString(s.title),
        description: sanitizeString(s.description),
        duration: sanitizeString(s.duration, 'Week ' + (idx + 1)),
      })),
      evaluationMetrics: sanitizeStringArray(idea.evaluationMetrics).slice(0, 5),
    }));

    res.json({
      batch: {
        projectType,
        domain: domain.slice(0, 140),
        ideas: normalizedIdeas,
      },
    });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

// 7a. AI Mock Interview - Question Generator
app.post('/api/ai/interview/questions', requireStudentAuth, async (req, res) => {
  try {
    const targetRole = sanitizeString(req.body?.targetRole);
    const branch = sanitizeString(req.body?.branch, 'Engineering');
    const skills = sanitizeStringArray(req.body?.skills);
    const programmingLanguages = sanitizeStringArray(req.body?.programmingLanguages);
    const interviewType = sanitizeString(req.body?.interviewType, 'Mixed');
    const difficulty = sanitizeString(req.body?.difficulty, 'Intermediate');

    if (!targetRole || targetRole.length < 2) {
      return res.status(400).json({ error: 'Please specify a target interview role.' });
    }
    if (!['Technical', 'HR', 'Mixed'].includes(interviewType)) {
      return res.status(400).json({ error: 'Interview type must be Technical, HR, or Mixed.' });
    }
    if (!['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
      return res.status(400).json({ error: 'Difficulty must be Beginner, Intermediate, or Advanced.' });
    }

    const typeInstruction =
      interviewType === 'Technical'
        ? 'All 5 questions must have type "Technical".'
        : interviewType === 'HR'
        ? 'All 5 questions must have type "HR".'
        : 'Include 3 "Technical" questions and 2 "HR" behavioral questions.';

    const prompt = `Generate exactly 5 realistic campus-placement / entry-level mock interview questions:
- Target Role: ${targetRole}
- Student Branch: ${branch}
- Interview Type: ${interviewType} (${typeInstruction})
- Difficulty: ${difficulty}
- Known Languages: ${programmingLanguages.length ? programmingLanguages.join(', ') : 'Core fundamentals'}
- Skills: ${skills.length ? skills.join(', ') : 'Engineering problem solving'}

For each question provide: id, type ("Technical"|"HR"), topic, question, and a concise 1-sentence hint guiding how to structure a strong response.`;

    const result = await generateStructuredJson<{
      questions: Array<{
        id: string;
        type: string;
        topic: string;
        question: string;
        hint: string;
      }>;
    }>({
      model: FAST_ROADMAP_MODEL,
      prompt,
      systemInstruction:
        'You are a technical recruiter and senior engineering interviewer. Generate realistic, fair, role-specific interview questions.',
      thinkingLevel: ThinkingLevel.MINIMAL,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                type: { type: Type.STRING },
                topic: { type: Type.STRING },
                question: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ['id', 'type', 'topic', 'question', 'hint'],
            },
          },
        },
        required: ['questions'],
      },
    });

    const questions = (result.questions || []).slice(0, 5).map((q, idx) => ({
      id: `iq-${idx + 1}`,
      type: (interviewType === 'HR'
        ? 'HR'
        : interviewType === 'Technical'
        ? 'Technical'
        : q.type === 'HR'
        ? 'HR'
        : 'Technical') as 'Technical' | 'HR',
      topic: sanitizeString(q.topic, targetRole),
      question: sanitizeString(q.question),
      hint: sanitizeString(q.hint),
    }));

    res.json({ questions });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

// 7b. AI Mock Interview - Answer Evaluator
app.post('/api/ai/interview/evaluate', requireStudentAuth, async (req, res) => {
  try {
    const targetRole = sanitizeString(req.body?.targetRole, 'Software Engineer');
    const interviewType = sanitizeString(req.body?.interviewType, 'Mixed');
    const difficulty = sanitizeString(req.body?.difficulty, 'Intermediate');
    const entriesInput = Array.isArray(req.body?.entries) ? req.body.entries : [];

    if (entriesInput.length === 0) {
      return res.status(400).json({ error: 'No interview answers submitted for evaluation.' });
    }

    const sanitizedEntries: Array<{
      questionId: string;
      type: 'Technical' | 'HR';
      topic: string;
      question: string;
      studentAnswer: string;
    }> = entriesInput.slice(0, 5).map((e: Record<string, unknown>, idx: number) => ({
      questionId: sanitizeString(e?.questionId, `iq-${idx + 1}`),
      type: (e?.type === 'HR' ? 'HR' : 'Technical') as 'Technical' | 'HR',
      topic: sanitizeString(e?.topic, targetRole),
      question: sanitizeString(e?.question),
      studentAnswer: sanitizeString(e?.studentAnswer).slice(0, 2000),
    }));

    const formattedTranscript = sanitizedEntries
      .map(
        (item, idx: number) =>
          `Q${idx + 1} [${item.type} · ${item.topic}] (id: ${item.questionId}): ${item.question}\nStudent Answer: ${item.studentAnswer || '(No answer provided)'}`
      )
      .join('\n\n');

    const prompt = `Evaluate this engineering student's mock interview answers honestly and constructively for the role "${targetRole}" (${interviewType}, ${difficulty} difficulty):

${formattedTranscript}

Provide:
- overallScore (0-100 integer reflecting accuracy, depth, and communication clarity; blank answers score 0)
- readinessLevel (e.g., "Strong Hire Signal", "Interview Ready", "Developing Foundation", "Needs Focused Practice")
- summary (2-3 sentence constructive overview)
- strengths (2-4 specific strengths demonstrated)
- weakAreas (2-4 specific weak areas to improve)
- questionFeedback (one entry per question matching questionId, with score 0-10, feedback, strongPoints, improvementTip, sampleStrongAnswer)`;

    const result = await generateStructuredJson<{
      overallScore: number;
      readinessLevel: string;
      summary: string;
      strengths: string[];
      weakAreas: string[];
      questionFeedback: Array<{
        questionId: string;
        score: number;
        feedback: string;
        strongPoints: string[];
        improvementTip: string;
        sampleStrongAnswer: string;
      }>;
    }>({
      prompt,
      systemInstruction:
        'You are a fair, constructive technical interviewer. Score strictly based on the actual content submitted by the student—never inflate scores for empty or vague answers.',
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.INTEGER },
          readinessLevel: { type: Type.STRING },
          summary: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          weakAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
          questionFeedback: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionId: { type: Type.STRING },
                score: { type: Type.INTEGER },
                feedback: { type: Type.STRING },
                strongPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvementTip: { type: Type.STRING },
                sampleStrongAnswer: { type: Type.STRING },
              },
              required: [
                'questionId',
                'score',
                'feedback',
                'strongPoints',
                'improvementTip',
                'sampleStrongAnswer',
              ],
            },
          },
        },
        required: [
          'overallScore',
          'readinessLevel',
          'summary',
          'strengths',
          'weakAreas',
          'questionFeedback',
        ],
      },
    });

    const mergedEntries = sanitizedEntries.map((item, idx) => {
      const fb =
        (result.questionFeedback || []).find((f) => f.questionId === item.questionId) ||
        result.questionFeedback?.[idx];
      return {
        ...item,
        score: Math.min(10, Math.max(0, Math.round(Number(fb?.score) || 0))),
        feedback: sanitizeString(fb?.feedback, 'No detailed feedback returned.'),
        strongPoints: sanitizeStringArray(fb?.strongPoints).slice(0, 4),
        improvementTip: sanitizeString(fb?.improvementTip),
        sampleStrongAnswer: sanitizeString(fb?.sampleStrongAnswer),
      };
    });

    res.json({
      evaluation: {
        targetRole: targetRole.slice(0, 140),
        interviewType: (['Technical', 'HR', 'Mixed'].includes(interviewType)
          ? interviewType
          : 'Mixed') as 'Technical' | 'HR' | 'Mixed',
        difficulty: (['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)
          ? difficulty
          : 'Intermediate') as 'Beginner' | 'Intermediate' | 'Advanced',
        overallScore: Math.min(100, Math.max(0, Math.round(Number(result.overallScore) || 0))),
        readinessLevel: sanitizeString(result.readinessLevel, 'Developing Foundation').slice(0, 75),
        summary: sanitizeString(result.summary).slice(0, 1450),
        strengths: sanitizeStringArray(result.strengths).slice(0, 6),
        weakAreas: sanitizeStringArray(result.weakAreas).slice(0, 6),
        entries: mergedEntries,
      },
    });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

// 8. English Communication Coach
app.post('/api/ai/english-coach', requireStudentAuth, async (req, res) => {
  try {
    const mode = sanitizeString(req.body?.mode);
    const promptUsed = sanitizeString(req.body?.promptUsed);
    const studentInput = typeof req.body?.studentInput === 'string' ? req.body.studentInput.trim() : '';
    const branch = sanitizeString(req.body?.branch, 'Engineering');
    const careerGoal = sanitizeString(req.body?.careerGoal, 'Software Engineer');

    if (mode !== 'grammar' && mode !== 'daily' && mode !== 'interview') {
      return res.status(400).json({ error: 'Invalid mode. Use grammar, daily, or interview.' });
    }

    if (mode === 'daily' && !studentInput) {
      // Generate a fresh daily practice challenge + vocabulary list
      const challenge = await generateStructuredJson<{
        dailyPrompt: string;
        focusSkill: string;
        vocabulary: Array<{
          word: string;
          partOfSpeech: string;
          meaning: string;
          example: string;
          tip: string;
        }>;
        miniTask: string;
      }>({
        model: FAST_ROADMAP_MODEL,
        prompt: `Create a daily professional English practice challenge for an engineering student (${branch}, aiming for ${careerGoal}):
- dailyPrompt: 1 engaging writing/speaking prompt (2-3 sentences max) related to engineering teamwork, project demos, or tech careers.
- focusSkill: short label (e.g., "Concise Clarity", "STAR Storytelling", "Technical Explaining").
- vocabulary: 5 useful workplace/technical English words (word, partOfSpeech, meaning, example, tip).
- miniTask: 1 quick exercise instruction asking the student to use at least 2 of the vocabulary words.`,
        systemInstruction:
          'You are a workplace English communication coach for engineering students. Keep examples natural, practical, and relevant to software/engineering careers.',
        thinkingLevel: ThinkingLevel.MINIMAL,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dailyPrompt: { type: Type.STRING },
            focusSkill: { type: Type.STRING },
            vocabulary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  partOfSpeech: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                  example: { type: Type.STRING },
                  tip: { type: Type.STRING },
                },
                required: ['word', 'partOfSpeech', 'meaning', 'example', 'tip'],
              },
            },
            miniTask: { type: Type.STRING },
          },
          required: ['dailyPrompt', 'focusSkill', 'vocabulary', 'miniTask'],
        },
      });
      return res.json({ challenge });
    }

    if (!studentInput || studentInput.length < 10) {
      return res
        .status(400)
        .json({ error: 'Please write at least 10 characters so the coach can review your English.' });
    }

    const modeGuidance =
      mode === 'grammar'
        ? 'Focus heavily on grammar, spelling, punctuation, tense consistency, and natural professional phrasing.'
        : mode === 'daily'
        ? 'Evaluate how clearly the student answered the daily engineering prompt, check vocabulary usage, and polish grammar.'
        : 'Evaluate this as a spoken interview communication response (clarity, STAR structure, confidence, avoiding filler words, professional tone).';

    const prompt = `Review this engineering student's English writing/speaking response:
Mode: ${mode}
Prompt / Context: ${promptUsed || 'General professional communication'}
Career Goal: ${careerGoal}
Student Response:
"${studentInput.slice(0, 3500)}"

${modeGuidance}
Return:
- score (0-100 clarity & accuracy score)
- summary (constructive 2-sentence assessment)
- improvedText (polished, natural professional rewrite keeping the student's meaning)
- corrections (specific phrase-level fixes: original, corrected, rule)
- vocabulary (3 stronger professional vocabulary upgrades relevant to their text)
- suggestions (3 personalized improvement suggestions)`;

    const feedback = await generateStructuredJson<{
      score: number;
      summary: string;
      improvedText: string;
      corrections: Array<{ original: string; corrected: string; rule: string }>;
      vocabulary: Array<{
        word: string;
        partOfSpeech: string;
        meaning: string;
        example: string;
        tip: string;
      }>;
      suggestions: string[];
    }>({
      prompt,
      systemInstruction:
        'You are a supportive English communication and interview coach specializing in non-native and university engineering students.',
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          improvedText: { type: Type.STRING },
          corrections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                corrected: { type: Type.STRING },
                rule: { type: Type.STRING },
              },
              required: ['original', 'corrected', 'rule'],
            },
          },
          vocabulary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                partOfSpeech: { type: Type.STRING },
                meaning: { type: Type.STRING },
                example: { type: Type.STRING },
                tip: { type: Type.STRING },
              },
              required: ['word', 'partOfSpeech', 'meaning', 'example', 'tip'],
            },
          },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['score', 'summary', 'improvedText', 'corrections', 'vocabulary', 'suggestions'],
      },
    });

    res.json({
      session: {
        mode,
        promptUsed: (promptUsed || 'Free-form English practice').slice(0, 580),
        studentInput: studentInput.slice(0, 3900),
        score: Math.min(100, Math.max(0, Math.round(Number(feedback.score) || 0))),
        summary: sanitizeString(feedback.summary).slice(0, 1450),
        improvedText: sanitizeString(feedback.improvedText, studentInput).slice(0, 3900),
        corrections: (feedback.corrections || []).slice(0, 15).map((c) => ({
          original: sanitizeString(c.original),
          corrected: sanitizeString(c.corrected),
          rule: sanitizeString(c.rule),
        })),
        vocabulary: (feedback.vocabulary || []).slice(0, 8).map((v) => ({
          word: sanitizeString(v.word),
          partOfSpeech: sanitizeString(v.partOfSpeech, 'verb'),
          meaning: sanitizeString(v.meaning),
          example: sanitizeString(v.example),
          tip: sanitizeString(v.tip),
        })),
        suggestions: sanitizeStringArray(feedback.suggestions).slice(0, 8),
      },
    });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillForge AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
