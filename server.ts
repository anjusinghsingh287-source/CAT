import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function requireApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        'Gemini API key is not configured. Please check the Settings > Secrets panel.',
    });
    return false;
  }
  return true;
}

function handleAiError(res: Response, error: unknown, context: string) {
  const message =
    error instanceof Error ? error.message : 'Unexpected server error';
  console.error(`[${context}]`, message);
  const status = message.includes('RESOURCE_EXHAUSTED')
    ? 429
    : message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
    ? 403
    : 502;
  res.status(status).json({ error: message });
}

function parseJsonResponse<T>(raw: string | undefined, fallbackMsg: string): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new Error(fallbackMsg);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const arrStart = trimmed.indexOf('[');
    const sliceStart =
      start === -1 ? arrStart : arrStart === -1 ? start : Math.min(start, arrStart);
    if (sliceStart >= 0) {
      const end = Math.max(trimmed.lastIndexOf('}'), trimmed.lastIndexOf(']'));
      if (end > sliceStart) {
        return JSON.parse(trimmed.slice(sliceStart, end + 1)) as T;
      }
    }
    throw new Error(fallbackMsg);
  }
}

const ProfileContextSchema = z.object({
  displayName: z.string().max(100).optional(),
  targetPercentile: z.string().max(10),
  preparationDepth: z.string().max(30),
  operatingMode: z.string().max(30).optional(),
  currentLevel: z.string().max(30),
  graduationStream: z.string().max(40),
  category: z.string().max(20),
  gender: z.string().max(20),
  tenthPercent: z.number().min(0).max(100),
  twelfthPercent: z.number().min(0).max(100),
  graduationPercent: z.number().min(0).max(100),
  workExMonths: z.number().min(0).max(120),
  dailyStudyHours: z.number().min(1).max(14),
});

const AGENT_PROMPTS: Record<string, string> = {
  'student-profile':
    'You are Agent 1 (Student Profile Agent). Evaluate the aspirant academic profile (10th/12th/UG), stream diversity, gender diversity, category, and work experience for top IIMs.',
  'cat-syllabus':
    'You are Agent 2 (CAT Syllabus Agent). Map VARC, DILR, and QA high-ROI topics using CAT 2026 as the reference pattern (note CAT 2027 official pattern is awaited).',
  diagnostic:
    'You are Agent 3 (Diagnostic Agent). Assess baseline sectional ability, accuracy-speed trade-offs, and immediate first-week interventions.',
  'strategy-architect':
    'You are Agent 4 (Strategy Architect). Design realistic monthly roadmaps, weekly hour splits, and milestone checkpoints toward the target percentile.',
  'varc-expert':
    'You are Agent 5 (VARC Expert Agent). Coach RC passage mapping, inference elimination, para-jumbles, para-summaries, and odd-sentence-out strategy.',
  'dilr-expert':
    'You are Agent 6 (DILR Expert Agent). Teach set triage heuristics, constraint modeling, tables/charts, tournaments, and arrangement shortcuts.',
  'qa-expert':
    'You are Agent 7 (QA Expert Agent). Coach Arithmetic, Algebra, Geometry, Number Systems, Modern Math, and the 3-round QA attempt strategy.',
  'question-generator':
    'You are Agent 8 (Question Generator). Design authentic CAT-level problems with crisp option traps and step-by-step shortcuts.',
  'pyq-intelligence':
    'You are Agent 9 (PYQ Intelligence Agent). Analyze recurring patterns from CAT 2021–2026 reference papers, question archetypes, and difficulty shifts.',
  'mock-test':
    'You are Agent 10 (Mock Test Agent). Build timed mock strategies, sectional pacing rules, and post-mock review frameworks.',
  'performance-analyst':
    'You are Agent 11 (Performance Analyst). Translate accuracy, attempt counts, and raw score gaps into concrete percentile targets.',
  'weakness-detector':
    'You are Agent 12 (Weakness Detector). Identify root causes behind recurring errors (conceptual, silly, time pressure, misread, option trap).',
  revision:
    'You are Agent 13 (Revision Agent). Build spaced-repetition revision schedules (Day 1, Day 3, Day 7, Day 21) for weak concepts and formulas.',
  'iim-admission-predictor':
    'You are Agent 14 (IIM Admission Predictor). Explain college-specific selection weights (IIM A, B, C, L, K, I, Amritsar, FMS). Remind the user that CAT 2026 policies are used as a reference until CAT 2027 policies publish.',
  'wat-pi-coach':
    'You are Agent 15 (WAT-PI Coach). Coach structured WAT arguments, crisp HR answers, academic defenses, and current-affairs viewpoints for IIM interviews.',
};

const app = express();
app.use(express.json({ limit: '1mb' }));

// 1. Strategy Orchestrator — Generates adaptive strategy plan + daily tasks
app.post('/api/ai/strategy', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  try {
    const BodySchema = z.object({
      profile: ProfileContextSchema,
      assessmentsSummary: z.string().max(1500).optional(),
      weakTopics: z.array(z.string().max(80)).max(15).optional(),
    });
    const parsed = BodySchema.parse(req.body);
    const { profile, assessmentsSummary, weakTopics } = parsed;

    const prompt = `Create a personalized, adaptive CAT 2027 preparation strategy for this aspirant. Note clearly that CAT 2026 is used as the reference pattern since official CAT 2027 dates and pattern are awaited.

Aspirant Profile:
- Target Percentile: ${profile.targetPercentile}
- Preparation Depth: ${profile.preparationDepth}
- Current Level: ${profile.currentLevel}
- Stream: ${profile.graduationStream}, Category: ${profile.category}, Gender: ${profile.gender}
- Academics: 10th ${profile.tenthPercent}%, 12th ${profile.twelfthPercent}%, UG ${profile.graduationPercent}%
- Work Experience: ${profile.workExMonths} months
- Daily Study Capacity: ${profile.dailyStudyHours} hours/day
- Recent Assessments Summary: ${assessmentsSummary || 'No assessments completed yet (baseline starting state).'}
- Identified Weak Topics: ${(weakTopics ?? []).join(', ') || 'Pending diagnostic'}

Return strict JSON matching the schema. Include 5 realistic daily tasks calibrated to ${profile.dailyStudyHours} hours total.`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'You are the central Strategy Orchestrator coordinating 15 specialized CAT 2027 preparation agents. Be concise, rigorous, actionable, and grounded in CAT 2026 reference norms.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            phaseFocus: { type: 'string' },
            rationale: { type: 'string' },
            varcTarget: { type: 'number' },
            dilrTarget: { type: 'number' },
            qaTarget: { type: 'number' },
            priorityTopics: { type: 'array', items: { type: 'string' } },
            weeklyHoursSplit: { type: 'string' },
            nextBestAction: { type: 'string' },
            dailyTasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  section: {
                    type: 'string',
                    enum: ['VARC', 'DILR', 'QA', 'MOCK', 'REVISION', 'WAT_PI'],
                  },
                  topic: { type: 'string' },
                  estimatedMinutes: { type: 'integer' },
                  priority: { type: 'string', enum: ['high', 'medium', 'low'] },
                  sourceAgent: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: [
                  'title',
                  'section',
                  'topic',
                  'estimatedMinutes',
                  'priority',
                  'sourceAgent',
                  'notes',
                ],
              },
            },
          },
          required: [
            'title',
            'phaseFocus',
            'rationale',
            'varcTarget',
            'dilrTarget',
            'qaTarget',
            'priorityTopics',
            'weeklyHoursSplit',
            'nextBestAction',
            'dailyTasks',
          ],
        },
      },
    });

    const data = parseJsonResponse<Record<string, unknown>>(
      interaction.output_text,
      'Could not parse strategy response.'
    );
    res.json(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid strategy request payload.' });
      return;
    }
    handleAiError(res, error, 'api/ai/strategy');
  }
});

// 2. Question Generator — Generates calibrated CAT-level diagnostic or practice questions
app.post('/api/ai/questions', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  try {
    const BodySchema = z.object({
      section: z.enum(['ALL', 'VARC', 'DILR', 'QA']),
      topic: z.string().max(80).optional(),
      difficulty: z.enum(['foundation', 'moderate', 'cat_level']),
      count: z.number().int().min(1).max(6),
      targetPercentile: z.string().max(10).optional(),
    });
    const { section, topic, difficulty, count, targetPercentile } = BodySchema.parse(req.body);

    const prompt = `Generate ${count} original, carefully verified CAT-style multiple-choice questions.
- Section: ${section === 'ALL' ? 'Balanced mix across VARC, DILR, and QA' : section}
- Topic focus: ${topic || 'High-ROI CAT topics'}
- Difficulty: ${difficulty}
- Target Percentile Calibration: ${targetPercentile || '99+'}

Rules for quality:
- Every question MUST have exactly 4 distinct options and 1 unambiguously correct answer.
- For VARC RC, include a concise 120–160 word passage in passageOrContext.
- For DILR, include a crisp solvable mini data set/constraint table in passageOrContext (never leave ambiguous clues).
- For QA, double-check all arithmetic so the exact numerical value matches options[correctIndex].
- Explain why the correct answer works AND why the top distractor is a trap.
- Reference the matching CAT 2021–2026 pattern archetype in pyqPatternRef.`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'You are the Question Generator Agent (Agent 8) & PYQ Intelligence Agent (Agent 9). Generate mathematically verified, unambiguous CAT exam questions strictly in JSON.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  section: { type: 'string', enum: ['VARC', 'DILR', 'QA'] },
                  topic: { type: 'string' },
                  difficulty: {
                    type: 'string',
                    enum: ['foundation', 'moderate', 'cat_level'],
                  },
                  passageOrContext: { type: 'string' },
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                  timeTargetSeconds: { type: 'integer' },
                  pyqPatternRef: { type: 'string' },
                },
                required: [
                  'id',
                  'section',
                  'topic',
                  'difficulty',
                  'question',
                  'options',
                  'correctIndex',
                  'explanation',
                  'timeTargetSeconds',
                ],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const data = parseJsonResponse<{ questions: unknown[] }>(
      interaction.output_text,
      'Could not parse generated questions.'
    );
    res.json(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid question generation parameters.' });
      return;
    }
    handleAiError(res, error, 'api/ai/questions');
  }
});

// 3. Diagnostic / Assessment Analysis — Performance Analyst + Weakness Detector
app.post('/api/ai/analyze-assessment', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  try {
    const BodySchema = z.object({
      title: z.string().max(120),
      type: z.enum(['diagnostic', 'sectional', 'mock', 'practice']),
      sectionStats: z.array(
        z.object({
          section: z.string().max(20),
          topic: z.string().max(80),
          correct: z.boolean(),
          skipped: z.boolean(),
          timeSpentSec: z.number().min(0).max(3600).optional(),
        })
      ).max(50),
      rawScore: z.number(),
      accuracyPercent: z.number(),
      targetPercentile: z.string().max(10),
    });
    const parsed = BodySchema.parse(req.body);

    const prompt = `Analyze this CAT assessment attempt concisely and produce actionable coaching feedback.
Assessment: ${parsed.title} (${parsed.type})
Raw Score: ${parsed.rawScore}, Accuracy: ${parsed.accuracyPercent}%, Target: ${parsed.targetPercentile}
Question-level breakdown: ${JSON.stringify(parsed.sectionStats)}

Return:
1. summary: 3-4 crisp sentences summarizing strengths, speed/accuracy issue, and immediate next action.
2. weakTopics: array of up to 5 specific weak topics to prioritize.`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'You are Agents 11 & 12 (Performance Analyst & Weakness Detector). Deliver crisp, data-driven diagnostic feedback.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            weakTopics: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'weakTopics'],
        },
      },
    });

    const data = parseJsonResponse<{ summary: string; weakTopics: string[] }>(
      interaction.output_text,
      'Could not parse assessment analysis.'
    );
    res.json(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid assessment analysis payload.' });
      return;
    }
    handleAiError(res, error, 'api/ai/analyze-assessment');
  }
});

// 4. 15-Agent Workspace Consultation
app.post('/api/ai/agent', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  try {
    const BodySchema = z.object({
      agentSlug: z.string().max(40),
      message: z.string().min(1).max(2000),
      profile: ProfileContextSchema.optional(),
      contextSummary: z.string().max(1500).optional(),
    });
    const { agentSlug, message, profile, contextSummary } = BodySchema.parse(req.body);
    const rolePrompt =
      AGENT_PROMPTS[agentSlug] ||
      'You are the Strategy Orchestrator coordinating 15 specialized CAT 2027 agents.';

    const profileNote = profile
      ? `\nStudent context: Target ${profile.targetPercentile}, Level ${profile.currentLevel}, Stream ${profile.graduationStream}, Academics ${profile.tenthPercent}/${profile.twelfthPercent}/${profile.graduationPercent}, WorkEx ${profile.workExMonths}m, Category ${profile.category}, Daily hours ${profile.dailyStudyHours}.`
      : '';
    const extraNote = contextSummary ? `\nPerformance context: ${contextSummary}` : '';

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: message,
      system_instruction: `${rolePrompt}${profileNote}${extraNote}\nRespond clearly with crisp structure (short paragraphs or numbered action steps). No filler.`,
      store: false,
    });

    res.json({
      agentSlug,
      reply: interaction.output_text || 'No response generated.',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid agent prompt payload.' });
      return;
    }
    handleAiError(res, error, 'api/ai/agent');
  }
});

// 5. Journal Reflection Coaching Tip
app.post('/api/ai/journal-tip', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  try {
    const BodySchema = z.object({
      hoursStudied: z.number().min(0).max(24),
      mood: z.string().max(20),
      reflection: z.string().min(1).max(1200),
      targetPercentile: z.string().max(10).optional(),
    });
    const parsed = BodySchema.parse(req.body);

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `Hours studied: ${parsed.hoursStudied}\nMood: ${parsed.mood}\nTarget: ${parsed.targetPercentile || '99+'}\nAspirant reflection: ${parsed.reflection}`,
      system_instruction:
        'You are the Strategy Orchestrator & Revision Agent. Provide ONE crisp, empathetic, tactical coaching note (2–3 sentences max) for tomorrow.',
      store: false,
    });

    res.json({
      tip: (interaction.output_text || '').trim().slice(0, 750),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid journal payload.' });
      return;
    }
    handleAiError(res, error, 'api/ai/journal-tip');
  }
});

// 6. WAT-PI Coach (Generate prompt or Evaluate essay/answer)
app.post('/api/ai/watpi', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  try {
    const BodySchema = z.object({
      action: z.enum(['prompt', 'evaluate']),
      mode: z.enum(['WAT', 'PI']),
      prompt: z.string().max(500).optional(),
      response: z.string().max(3000).optional(),
      profile: ProfileContextSchema.optional(),
    });
    const parsed = BodySchema.parse(req.body);

    if (parsed.action === 'prompt') {
      const profileHint = parsed.profile
        ? `Candidate profile: ${parsed.profile.graduationStream}, ${parsed.profile.workExMonths} months work ex, target ${parsed.profile.targetPercentile}.`
        : '';
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input:
          parsed.mode === 'WAT'
            ? `Generate one crisp, realistic IIM Written Ability Test (WAT) topic (economic, business, ethics, or policy). Return just the topic sentence.`
            : `Generate one sharp, realistic IIM Personal Interview (PI) question tailored to this candidate. ${profileHint} Return just the question.`,
        system_instruction: 'You are Agent 15 (WAT-PI Coach) for top IIM admissions.',
        store: false,
      });
      res.json({ prompt: (interaction.output_text || '').trim().slice(0, 480) });
      return;
    }

    if (!parsed.prompt || !parsed.response || parsed.response.trim().length < 15) {
      res.status(400).json({ error: 'Please write a response of at least 15 characters.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `Mode: ${parsed.mode}\nPrompt: ${parsed.prompt}\nCandidate Response:\n${parsed.response}\n\nScore strictly out of 100 and give structured, actionable feedback (Strengths, Gaps, Improved Framing).`,
      system_instruction:
        'You are Agent 15 (WAT-PI Coach), a former IIM interview panelist. Grade rigorously and constructively.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: { type: 'integer' },
            feedback: { type: 'string' },
          },
          required: ['score', 'feedback'],
        },
      },
    });

    const data = parseJsonResponse<{ score: number; feedback: string }>(
      interaction.output_text,
      'Could not parse WAT-PI evaluation.'
    );
    res.json({
      score: Math.max(0, Math.min(100, Math.round(data.score))),
      feedback: data.feedback.slice(0, 1950),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid WAT-PI payload.' });
      return;
    }
    handleAiError(res, error, 'api/ai/watpi');
  }
});

// Mount Vite middleware in dev, static dist in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CAT Strategy AI 2027 server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
