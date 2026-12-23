import { GoogleGenAI } from '@google/genai';
import type {
  AnalyticsInsight,
  KeyConcept,
  PlanSubjectInput,
  QuizQuestion,
  SummarySection,
} from '../types.ts';

const MODEL_NAME = 'gemini-helium';

function getClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'AI generation is not configured because GEMINI_API_KEY is missing. Please add it in Settings > Secrets, or explore the clearly labelled Sample Demo Mode.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env['GEMINI_API_KEY'];
  return Boolean(apiKey && apiKey.trim().length > 0 && apiKey !== 'MY_GEMINI_API_KEY');
}

function truncateMaterial(text: string, maxChars = 32000): string {
  const cleaned = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars)}\n\n[Document truncated to fit context limit.]`;
}

function parseJsonResponse<T>(raw: string | undefined, fallbackLabel: string): T {
  const trimmed = raw?.trim();
  if (!trimmed) {
    throw new Error(`The AI returned an empty response while generating ${fallbackLabel}.`);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch (err) {
    console.error(`Failed to parse JSON for ${fallbackLabel}:`, trimmed.slice(0, 400), err);
    throw new Error(`The AI returned an unexpected format for ${fallbackLabel}. Please try again.`);
  }
}

export async function extractPdfTextWithAI(base64Data: string): Promise<string> {
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: [
      {
        type: 'document',
        mime_type: 'application/pdf',
        data: base64Data,
      },
      {
        type: 'text',
        text: 'Extract all readable study text from this PDF document cleanly, preserving headings, bullet points, formulas, and key definitions. Output plain text only.',
      },
    ],
    system_instruction:
      'You are an accurate academic document transcription engine. Extract text faithfully without inventing facts.',
    store: false,
  });
  return interaction.output_text?.trim() ?? '';
}

export async function generateSummaryWithAI(params: {
  title: string;
  subject: string;
  text: string;
  mode: 'short' | 'detailed';
}): Promise<{
  title: string;
  overview: string;
  sections: SummarySection[];
  keyConcepts: KeyConcept[];
}> {
  const ai = getClient();
  const isDetailed = params.mode === 'detailed';
  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: `Document Title: ${params.title}\nSubject: ${params.subject}\nMode: ${
      isDetailed ? 'Detailed study guide summary' : 'Concise quick-review summary'
    }\n\nStudy Material:\n${truncateMaterial(params.text)}`,
    system_instruction: isDetailed
      ? 'You are an expert university tutor. Produce a thorough, well-structured detailed summary with 4 to 6 logical sections. Each section must have clear bullet points and an easy-to-understand plain-English explanation that helps college students grasp the concept fast. Highlight 6 to 10 key concepts with crisp definitions.'
      : 'You are an expert university tutor. Produce a concise, high-yield short summary with 2 to 3 focused sections. Each section should have 3 to 4 crisp bullet points and a brief easy-to-understand takeaway explanation. Highlight 4 to 6 essential key concepts with crisp definitions.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Clear summary title.' },
          overview: {
            type: 'string',
            description: '2-3 sentence executive overview of the material.',
          },
          sections: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                heading: { type: 'string' },
                bullets: {
                  type: 'array',
                  items: { type: 'string' },
                },
                simpleExplanation: {
                  type: 'string',
                  description: 'Beginner-friendly explanation or analogy.',
                },
              },
              required: ['heading', 'bullets', 'simpleExplanation'],
            },
          },
          keyConcepts: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                term: { type: 'string' },
                definition: { type: 'string' },
              },
              required: ['term', 'definition'],
            },
          },
        },
        required: ['title', 'overview', 'sections', 'keyConcepts'],
      },
    },
  });

  return parseJsonResponse(interaction.output_text, 'summary');
}

export async function generateFlashcardsWithAI(params: {
  title: string;
  subject: string;
  text: string;
  count: number;
}): Promise<Array<{ question: string; answer: string; topic: string }>> {
  const ai = getClient();
  const safeCount = Math.min(Math.max(params.count, 4), 15);
  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: `Document Title: ${params.title}\nSubject: ${params.subject}\nCreate exactly ${safeCount} high-value study flashcards covering definitions, mechanisms, comparisons, and exam-relevant facts from this text.\n\nStudy Material:\n${truncateMaterial(params.text)}`,
    system_instruction:
      'You are an experienced educator designing active-recall flashcards for college exams. Write clear, specific questions and concise, memorable answers grounded strictly in the provided text.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            question: { type: 'string' },
            answer: { type: 'string' },
            topic: { type: 'string', description: 'Short 2-4 word subtopic label.' },
          },
          required: ['question', 'answer', 'topic'],
        },
      },
    },
  });

  return parseJsonResponse(interaction.output_text, 'flashcards');
}

export async function generateQuizWithAI(params: {
  title: string;
  subject: string;
  text: string;
  count: number;
}): Promise<{ title: string; questions: QuizQuestion[] }> {
  const ai = getClient();
  const safeCount = Math.min(Math.max(params.count, 3), 12);
  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: `Document Title: ${params.title}\nSubject: ${params.subject}\nGenerate exactly ${safeCount} multiple-choice exam questions based strictly on this document. Each question must have exactly 4 plausible options, a 0-based correctIndex (0, 1, 2, or 3), a clear explanation referencing why the answer is right, and a short topic label.\n\nStudy Material:\n${truncateMaterial(params.text)}`,
    system_instruction:
      'You are a university exam author. Create unambiguous, conceptually rigorous multiple-choice questions with plausible distractors and supportive educational explanations.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                options: {
                  type: 'array',
                  items: { type: 'string' },
                  minItems: 4,
                  maxItems: 4,
                },
                correctIndex: { type: 'integer', minimum: 0, maximum: 3 },
                explanation: { type: 'string' },
                topic: { type: 'string' },
              },
              required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
            },
          },
        },
        required: ['title', 'questions'],
      },
    },
  });

  return parseJsonResponse(interaction.output_text, 'quiz');
}

export async function generateStudyPlanWithAI(params: {
  title: string;
  subjects: PlanSubjectInput[];
  dailyHours: number;
  todayIso: string;
}): Promise<{
  overview: string;
  tasks: Array<{
    subject: string;
    topic: string;
    title: string;
    description: string;
    studyDate: string;
    durationMinutes: number;
    sessionType: 'study' | 'practice' | 'review' | 'quiz';
  }>;
}> {
  const ai = getClient();
  const subjectsSummary = params.subjects
    .map(
      (s) =>
        `- Subject: ${s.subject} | Exam Date: ${s.examDate} | Difficulty: ${
          s.difficulty ?? 'medium'
        } | Topics: ${s.topics.join(', ')}`,
    )
    .join('\n');

  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: `Plan Title: ${params.title}\nStart Date (Today): ${params.todayIso}\nAvailable Daily Study Hours: ${params.dailyHours}\nSubjects and Exams:\n${subjectsSummary}\n\nGenerate a practical, balanced daily study timetable starting on ${params.todayIso}. Break large topics into smaller focused sessions (30 to 60 minutes each). Do not exceed ${params.dailyHours * 60} total minutes per day. Schedule active review and self-quiz sessions closer to each exam date. Cap the schedule at 24 well-chosen sessions spanning the upcoming days up to the nearest exam dates.`,
    system_instruction:
      'You are an academic success coach. Create realistic, spaced-repetition study schedules with clear session dates (YYYY-MM-DD), concise task titles, and actionable study instructions.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          overview: { type: 'string' },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                subject: { type: 'string' },
                topic: { type: 'string' },
                title: { type: 'string' },
                description: { type: 'string' },
                studyDate: { type: 'string', description: 'Date formatted YYYY-MM-DD' },
                durationMinutes: { type: 'integer', minimum: 15, maximum: 120 },
                sessionType: {
                  type: 'string',
                  enum: ['study', 'practice', 'review', 'quiz'],
                },
              },
              required: [
                'subject',
                'topic',
                'title',
                'description',
                'studyDate',
                'durationMinutes',
                'sessionType',
              ],
            },
          },
        },
        required: ['overview', 'tasks'],
      },
    },
  });

  return parseJsonResponse(interaction.output_text, 'study plan');
}

export async function generateAnalyticsInsightsWithAI(params: {
  subjectStats: Array<{
    subject: string;
    averageScore: number;
    quizCount: number;
    flashcardsKnown: number;
    flashcardsReview: number;
    tasksCompleted: number;
    tasksTotal: number;
  }>;
  topicsNeedingRevision: Array<{ topic: string; subject: string; reason: string }>;
  completionPct: number;
}): Promise<AnalyticsInsight> {
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: `Student Performance Data:\nOverall Study Task Completion: ${params.completionPct}%\nSubject Breakdown:\n${JSON.stringify(
      params.subjectStats,
      null,
      2,
    )}\nTopics Needing Revision:\n${JSON.stringify(
      params.topicsNeedingRevision,
      null,
      2,
    )}\n\nProvide 3 to 5 specific, encouraging, actionable improvement suggestions based strictly on this real performance data.`,
    system_instruction:
      'You are a supportive academic mentor analyzing a college student’s real study metrics. Keep recommendations concrete, realistic, and focused on study strategy.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          headline: { type: 'string' },
          summary: { type: 'string' },
          suggestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                action: { type: 'string' },
                priority: { type: 'string', enum: ['high', 'medium', 'low'] },
              },
              required: ['title', 'action', 'priority'],
            },
          },
        },
        required: ['headline', 'summary', 'suggestions'],
      },
    },
  });

  return parseJsonResponse(interaction.output_text, 'analytics insights');
}
