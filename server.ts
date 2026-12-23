import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import mammoth from 'mammoth';
import { extractText } from 'unpdf';
import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

import { db } from './src/db/index.ts';
import {
  flashcards,
  quizAttempts,
  studyMaterials,
  studyPlans,
  studyTasks,
  summaries,
} from './src/db/schema.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  extractPdfTextWithAI,
  generateAnalyticsInsightsWithAI,
  generateFlashcardsWithAI,
  generateQuizWithAI,
  generateStudyPlanWithAI,
  generateSummaryWithAI,
  isGeminiConfigured,
} from './src/lib/gemini.ts';
import type { AnalyticsData, SubjectStat } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

// File upload configuration (in-memory only, 10MB max, strict type filter)
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Only PDF, DOCX, and TXT files are supported.'));
      return;
    }
    cb(null, true);
  },
});

function parseIdParam(raw: string | string[] | undefined): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val) return null;
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function handleRouteError(res: Response, error: unknown, fallback: string) {
  console.error(fallback, error);
  const message = error instanceof Error ? error.message : fallback;
  const isClientError =
    message.includes('GEMINI_API_KEY') ||
    message.includes('Only PDF') ||
    message.includes('No readable text') ||
    message.includes('Invalid') ||
    message.includes('not found');
  const status = message.includes('not found')
    ? 404
    : message.includes('GEMINI_API_KEY')
      ? 503
      : isClientError
        ? 400
        : 500;
  res.status(status).json({ error: message });
}

// ---------------------------------------------------------------------------
// Health & Configuration Endpoint (no secrets exposed)
// ---------------------------------------------------------------------------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    aiConfigured: isGeminiConfigured(),
  });
});

// ---------------------------------------------------------------------------
// Profile endpoint
// ---------------------------------------------------------------------------
app.get('/api/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({
    user: {
      uid: req.user!.uid,
      email: req.user!.email ?? '',
      displayName: req.user!.name ?? null,
      photoUrl: req.user!.picture ?? null,
    },
    aiConfigured: isGeminiConfigured(),
  });
});

// ---------------------------------------------------------------------------
// Dashboard Overview
// ---------------------------------------------------------------------------
app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUserId!;
    const [materialsRows, summariesRows, flashcardsRows, quizzesRows, tasksRows] =
      await Promise.all([
        db
          .select()
          .from(studyMaterials)
          .where(eq(studyMaterials.userId, userId))
          .orderBy(desc(studyMaterials.createdAt)),
        db
          .select({ id: summaries.id })
          .from(summaries)
          .where(eq(summaries.userId, userId)),
        db
          .select({ id: flashcards.id, status: flashcards.status })
          .from(flashcards)
          .where(eq(flashcards.userId, userId)),
        db
          .select({
            id: quizAttempts.id,
            title: quizAttempts.title,
            subject: quizAttempts.subject,
            score: quizAttempts.score,
            totalQuestions: quizAttempts.totalQuestions,
            percentage: quizAttempts.percentage,
            completedAt: quizAttempts.completedAt,
          })
          .from(quizAttempts)
          .where(eq(quizAttempts.userId, userId))
          .orderBy(desc(quizAttempts.createdAt)),
        db
          .select()
          .from(studyTasks)
          .where(eq(studyTasks.userId, userId))
          .orderBy(asc(studyTasks.studyDate), asc(studyTasks.id)),
      ]);

    const completedQuizzes = quizzesRows.filter((q) => q.completedAt !== null && q.percentage !== null);
    const averageQuizScore =
      completedQuizzes.length > 0
        ? Math.round(
            completedQuizzes.reduce((acc, q) => acc + (q.percentage ?? 0), 0) /
              completedQuizzes.length,
          )
        : null;

    const flashcardsMastered = flashcardsRows.filter((f) => f.status === 'known').length;
    const flashcardsReview = flashcardsRows.filter((f) => f.status === 'review').length;
    const completedTasks = tasksRows.filter((t) => t.completed).length;
    const studyProgressPct =
      tasksRows.length > 0 ? Math.round((completedTasks / tasksRows.length) * 100) : 0;

    const upcomingTasks = tasksRows.filter((t) => !t.completed).slice(0, 6);

    res.json({
      stats: {
        totalMaterials: materialsRows.length,
        totalSummaries: summariesRows.length,
        totalFlashcards: flashcardsRows.length,
        flashcardsMastered,
        flashcardsReview,
        quizzesCompleted: completedQuizzes.length,
        averageQuizScore,
        totalTasks: tasksRows.length,
        completedTasks,
        studyProgressPct,
      },
      upcomingTasks: upcomingTasks.map((t) => ({
        ...t,
        completedAt: t.completedAt ? t.completedAt.toISOString() : null,
        createdAt: t.createdAt.toISOString(),
      })),
      recentMaterials: materialsRows.slice(0, 5).map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      })),
      recentQuizzes: completedQuizzes.slice(0, 5).map((q) => ({
        ...q,
        completedAt: q.completedAt ? q.completedAt.toISOString() : null,
      })),
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load dashboard overview.');
  }
});

// ---------------------------------------------------------------------------
// Study Materials Upload & Management
// ---------------------------------------------------------------------------
app.get('/api/materials', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUserId!;
    const rows = await db
      .select()
      .from(studyMaterials)
      .where(eq(studyMaterials.userId, userId))
      .orderBy(desc(studyMaterials.createdAt));

    res.json({
      materials: rows.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to fetch study materials.');
  }
});

app.post(
  '/api/materials/upload',
  requireAuth,
  (req: AuthRequest, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message =
          err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
            ? 'File size exceeds the 10 MB limit.'
            : err instanceof Error
              ? err.message
              : 'File upload failed.';
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.dbUserId!;
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please select a PDF, DOCX, or TXT file to upload.' });
        return;
      }

      const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const rawSubject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';

      const safeFileName = path.basename(file.originalname).slice(0, 180);
      const ext = path.extname(safeFileName).toLowerCase();
      const fileType = ext === '.pdf' ? 'pdf' : ext === '.docx' ? 'docx' : 'txt';
      const defaultTitle = safeFileName.replace(/\.(pdf|docx|txt)$/i, '').replace(/[_-]+/g, ' ').trim();
      const title = (rawTitle || defaultTitle || 'Untitled Study Material').slice(0, 140);
      const subject = (rawSubject || 'General Studies').slice(0, 80);

      let extractedText = '';

      if (fileType === 'txt') {
        extractedText = file.buffer.toString('utf-8').trim();
      } else if (fileType === 'docx') {
        const result = await mammoth.extractRawText({ buffer: file.buffer });
        extractedText = (result.value ?? '').trim();
      } else if (fileType === 'pdf') {
        try {
          const pdfResult = await extractText(new Uint8Array(file.buffer), { mergePages: true });
          const rawText = Array.isArray(pdfResult.text)
            ? pdfResult.text.join('\n\n')
            : pdfResult.text ?? '';
          extractedText = rawText.trim();
        } catch (pdfErr) {
          console.warn('Standard PDF text extraction returned error, checking AI fallback:', pdfErr);
        }

        // If PDF appears scanned or empty, attempt Gemini document OCR when configured
        if (extractedText.length < 40 && isGeminiConfigured()) {
          extractedText = await extractPdfTextWithAI(file.buffer.toString('base64'));
        }
      }

      if (extractedText.length < 15) {
        res.status(400).json({
          error:
            'No readable text could be extracted from this file. Please upload a text-based PDF, DOCX, or TXT document with study content.',
        });
        return;
      }

      const wordCount = countWords(extractedText);

      const [inserted] = await db
        .insert(studyMaterials)
        .values({
          userId,
          title,
          subject,
          fileName: safeFileName,
          fileType,
          fileSize: file.size,
          extractedText,
          wordCount,
        })
        .returning();

      res.status(201).json({
        material: {
          ...inserted,
          createdAt: inserted.createdAt.toISOString(),
        },
      });
    } catch (error) {
      handleRouteError(res, error, 'Failed to process uploaded study material.');
    }
  },
);

const createTextMaterialSchema = z.object({
  title: z.string().trim().min(2).max(140),
  subject: z.string().trim().min(2).max(80),
  text: z.string().trim().min(30, 'Please enter at least 30 characters of study notes.').max(120000),
});

app.post('/api/materials/paste', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = createTextMaterialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid study notes input.' });
      return;
    }

    const userId = req.dbUserId!;
    const { title, subject, text } = parsed.data;
    const wordCount = countWords(text);
    const fileName = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) || 'notes'}.txt`;

    const [inserted] = await db
      .insert(studyMaterials)
      .values({
        userId,
        title,
        subject,
        fileName,
        fileType: 'txt',
        fileSize: Buffer.byteLength(text, 'utf-8'),
        extractedText: text,
        wordCount,
      })
      .returning();

    res.status(201).json({
      material: {
        ...inserted,
        createdAt: inserted.createdAt.toISOString(),
      },
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to save pasted study notes.');
  }
});

app.delete('/api/materials/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }
    const deleted = await db
      .delete(studyMaterials)
      .where(and(eq(studyMaterials.id, id), eq(studyMaterials.userId, req.dbUserId!)))
      .returning({ id: studyMaterials.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }
    res.json({ deletedId: id });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete study material.');
  }
});

// ---------------------------------------------------------------------------
// AI Summaries
// ---------------------------------------------------------------------------
app.get('/api/summaries', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUserId!;
    const rows = await db
      .select({
        id: summaries.id,
        materialId: summaries.materialId,
        materialTitle: studyMaterials.title,
        subject: studyMaterials.subject,
        mode: summaries.mode,
        title: summaries.title,
        overview: summaries.overview,
        sections: summaries.sectionsJson,
        keyConcepts: summaries.keyConceptsJson,
        createdAt: summaries.createdAt,
      })
      .from(summaries)
      .innerJoin(studyMaterials, eq(summaries.materialId, studyMaterials.id))
      .where(eq(summaries.userId, userId))
      .orderBy(desc(summaries.createdAt));

    res.json({
      summaries: rows.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to fetch summaries.');
  }
});

const generateSummarySchema = z.object({
  materialId: z.number().int().positive(),
  mode: z.enum(['short', 'detailed']),
});

app.post('/api/ai/summary', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = generateSummarySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select a valid document and summary mode.' });
      return;
    }

    const userId = req.dbUserId!;
    const [material] = await db
      .select()
      .from(studyMaterials)
      .where(and(eq(studyMaterials.id, parsed.data.materialId), eq(studyMaterials.userId, userId)))
      .limit(1);

    if (!material) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }

    const aiResult = await generateSummaryWithAI({
      title: material.title,
      subject: material.subject,
      text: material.extractedText,
      mode: parsed.data.mode,
    });

    const [saved] = await db
      .insert(summaries)
      .values({
        userId,
        materialId: material.id,
        mode: parsed.data.mode,
        title: aiResult.title,
        overview: aiResult.overview,
        sectionsJson: aiResult.sections,
        keyConceptsJson: aiResult.keyConcepts,
      })
      .returning();

    res.status(201).json({
      summary: {
        id: saved.id,
        materialId: saved.materialId,
        materialTitle: material.title,
        subject: material.subject,
        mode: saved.mode,
        title: saved.title,
        overview: saved.overview,
        sections: saved.sectionsJson,
        keyConcepts: saved.keyConceptsJson,
        createdAt: saved.createdAt.toISOString(),
      },
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to generate AI summary.');
  }
});

app.delete('/api/summaries/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'Invalid summary ID.' });
      return;
    }
    const deleted = await db
      .delete(summaries)
      .where(and(eq(summaries.id, id), eq(summaries.userId, req.dbUserId!)))
      .returning({ id: summaries.id });
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Summary not found.' });
      return;
    }
    res.json({ deletedId: id });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete summary.');
  }
});

// ---------------------------------------------------------------------------
// AI Flashcards
// ---------------------------------------------------------------------------
app.get('/api/flashcards', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUserId!;
    const rows = await db
      .select({
        id: flashcards.id,
        materialId: flashcards.materialId,
        materialTitle: studyMaterials.title,
        subject: flashcards.subject,
        question: flashcards.question,
        answer: flashcards.answer,
        topic: flashcards.topic,
        status: flashcards.status,
        lastReviewedAt: flashcards.lastReviewedAt,
        createdAt: flashcards.createdAt,
      })
      .from(flashcards)
      .innerJoin(studyMaterials, eq(flashcards.materialId, studyMaterials.id))
      .where(eq(flashcards.userId, userId))
      .orderBy(desc(flashcards.createdAt));

    res.json({
      flashcards: rows.map((f) => ({
        ...f,
        lastReviewedAt: f.lastReviewedAt ? f.lastReviewedAt.toISOString() : null,
        createdAt: f.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to fetch flashcards.');
  }
});

const generateFlashcardsSchema = z.object({
  materialId: z.number().int().positive(),
  count: z.number().int().min(4).max(15).default(8),
});

app.post('/api/ai/flashcards', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = generateFlashcardsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid flashcard generation request.' });
      return;
    }

    const userId = req.dbUserId!;
    const [material] = await db
      .select()
      .from(studyMaterials)
      .where(and(eq(studyMaterials.id, parsed.data.materialId), eq(studyMaterials.userId, userId)))
      .limit(1);

    if (!material) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }

    const generated = await generateFlashcardsWithAI({
      title: material.title,
      subject: material.subject,
      text: material.extractedText,
      count: parsed.data.count,
    });

    if (!Array.isArray(generated) || generated.length === 0) {
      res.status(500).json({ error: 'No flashcards were generated. Please try again.' });
      return;
    }

    const inserted = await db
      .insert(flashcards)
      .values(
        generated.map((card) => ({
          userId,
          materialId: material.id,
          subject: material.subject,
          question: card.question,
          answer: card.answer,
          topic: card.topic || material.subject,
          status: 'new',
        })),
      )
      .returning();

    res.status(201).json({
      flashcards: inserted.map((f) => ({
        ...f,
        materialTitle: material.title,
        lastReviewedAt: null,
        createdAt: f.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to generate AI flashcards.');
  }
});

const updateFlashcardStatusSchema = z.object({
  status: z.enum(['new', 'known', 'review']),
});

app.patch('/api/flashcards/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    const parsed = updateFlashcardStatusSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: 'Invalid flashcard update request.' });
      return;
    }

    const [updated] = await db
      .update(flashcards)
      .set({
        status: parsed.data.status,
        lastReviewedAt: new Date(),
      })
      .where(and(eq(flashcards.id, id), eq(flashcards.userId, req.dbUserId!)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Flashcard not found.' });
      return;
    }

    res.json({
      flashcard: {
        ...updated,
        lastReviewedAt: updated.lastReviewedAt ? updated.lastReviewedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update flashcard status.');
  }
});

app.delete('/api/flashcards/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'Invalid flashcard ID.' });
      return;
    }
    const deleted = await db
      .delete(flashcards)
      .where(and(eq(flashcards.id, id), eq(flashcards.userId, req.dbUserId!)))
      .returning({ id: flashcards.id });
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Flashcard not found.' });
      return;
    }
    res.json({ deletedId: id });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete flashcard.');
  }
});

// ---------------------------------------------------------------------------
// AI Quizzes & History
// ---------------------------------------------------------------------------
app.get('/api/quizzes', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUserId!;
    const rows = await db
      .select({
        id: quizAttempts.id,
        materialId: quizAttempts.materialId,
        materialTitle: studyMaterials.title,
        subject: quizAttempts.subject,
        title: quizAttempts.title,
        questions: quizAttempts.questionsJson,
        answers: quizAttempts.answersJson,
        score: quizAttempts.score,
        totalQuestions: quizAttempts.totalQuestions,
        percentage: quizAttempts.percentage,
        completedAt: quizAttempts.completedAt,
        createdAt: quizAttempts.createdAt,
      })
      .from(quizAttempts)
      .innerJoin(studyMaterials, eq(quizAttempts.materialId, studyMaterials.id))
      .where(eq(quizAttempts.userId, userId))
      .orderBy(desc(quizAttempts.createdAt));

    res.json({
      quizzes: rows.map((q) => ({
        ...q,
        completedAt: q.completedAt ? q.completedAt.toISOString() : null,
        createdAt: q.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to fetch quizzes.');
  }
});

const generateQuizSchema = z.object({
  materialId: z.number().int().positive(),
  count: z.number().int().min(3).max(12).default(5),
});

app.post('/api/ai/quiz', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = generateQuizSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid quiz generation request.' });
      return;
    }

    const userId = req.dbUserId!;
    const [material] = await db
      .select()
      .from(studyMaterials)
      .where(and(eq(studyMaterials.id, parsed.data.materialId), eq(studyMaterials.userId, userId)))
      .limit(1);

    if (!material) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }

    const generated = await generateQuizWithAI({
      title: material.title,
      subject: material.subject,
      text: material.extractedText,
      count: parsed.data.count,
    });

    const sanitizedQuestions = (generated.questions ?? []).filter(
      (q) =>
        typeof q.question === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        Number.isInteger(q.correctIndex) &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3,
    );

    if (sanitizedQuestions.length === 0) {
      res.status(500).json({ error: 'Could not generate valid quiz questions. Please try again.' });
      return;
    }

    const [saved] = await db
      .insert(quizAttempts)
      .values({
        userId,
        materialId: material.id,
        subject: material.subject,
        title: generated.title || `${material.title} Quiz`,
        questionsJson: sanitizedQuestions,
        answersJson: null,
        score: null,
        totalQuestions: sanitizedQuestions.length,
        percentage: null,
        completedAt: null,
      })
      .returning();

    res.status(201).json({
      quiz: {
        id: saved.id,
        materialId: saved.materialId,
        materialTitle: material.title,
        subject: saved.subject,
        title: saved.title,
        questions: saved.questionsJson,
        answers: null,
        score: null,
        totalQuestions: saved.totalQuestions,
        percentage: null,
        completedAt: null,
        createdAt: saved.createdAt.toISOString(),
      },
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to generate AI quiz.');
  }
});

const submitQuizSchema = z.object({
  answers: z.array(z.number().int().min(-1).max(3)),
});

app.post('/api/quizzes/:id/submit', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    const parsed = submitQuizSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: 'Invalid quiz submission.' });
      return;
    }

    const userId = req.dbUserId!;
    const [existing] = await db
      .select()
      .from(quizAttempts)
      .where(and(eq(quizAttempts.id, id), eq(quizAttempts.userId, userId)))
      .limit(1);

    if (!existing) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const questions = existing.questionsJson;
    if (parsed.data.answers.length !== questions.length) {
      res.status(400).json({ error: 'Please answer all quiz questions before submitting.' });
      return;
    }

    let score = 0;
    questions.forEach((q, idx) => {
      if (parsed.data.answers[idx] === q.correctIndex) {
        score += 1;
      }
    });
    const percentage = Math.round((score / questions.length) * 100);

    const [updated] = await db
      .update(quizAttempts)
      .set({
        answersJson: parsed.data.answers,
        score,
        percentage,
        completedAt: new Date(),
      })
      .where(and(eq(quizAttempts.id, id), eq(quizAttempts.userId, userId)))
      .returning();

    res.json({
      quiz: {
        id: updated.id,
        materialId: updated.materialId,
        subject: updated.subject,
        title: updated.title,
        questions: updated.questionsJson,
        answers: updated.answersJson,
        score: updated.score,
        totalQuestions: updated.totalQuestions,
        percentage: updated.percentage,
        completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to submit quiz answers.');
  }
});

app.delete('/api/quizzes/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'Invalid quiz ID.' });
      return;
    }
    const deleted = await db
      .delete(quizAttempts)
      .where(and(eq(quizAttempts.id, id), eq(quizAttempts.userId, req.dbUserId!)))
      .returning({ id: quizAttempts.id });
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }
    res.json({ deletedId: id });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete quiz.');
  }
});

// ---------------------------------------------------------------------------
// Personalised Study Planner & Tasks
// ---------------------------------------------------------------------------
app.get('/api/plans', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUserId!;
    const [plansRows, tasksRows] = await Promise.all([
      db
        .select()
        .from(studyPlans)
        .where(eq(studyPlans.userId, userId))
        .orderBy(desc(studyPlans.createdAt)),
      db
        .select()
        .from(studyTasks)
        .where(eq(studyTasks.userId, userId))
        .orderBy(asc(studyTasks.studyDate), asc(studyTasks.id)),
    ]);

    const tasksByPlan = new Map<number, typeof tasksRows>();
    tasksRows.forEach((task) => {
      const list = tasksByPlan.get(task.planId) ?? [];
      list.push(task);
      tasksByPlan.set(task.planId, list);
    });

    res.json({
      plans: plansRows.map((p) => ({
        id: p.id,
        title: p.title,
        subjects: p.subjectsJson,
        dailyHours: p.dailyHours,
        overview: p.overview,
        createdAt: p.createdAt.toISOString(),
        tasks: (tasksByPlan.get(p.id) ?? []).map((t) => ({
          ...t,
          completedAt: t.completedAt ? t.completedAt.toISOString() : null,
          createdAt: t.createdAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load study plans.');
  }
});

const generatePlanSchema = z.object({
  title: z.string().trim().min(2).max(120),
  dailyHours: z.number().int().min(1).max(10),
  subjects: z
    .array(
      z.object({
        subject: z.string().trim().min(1).max(80),
        topics: z.array(z.string().trim().min(1).max(100)).min(1).max(15),
        examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format for exam date.'),
        difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
      }),
    )
    .min(1)
    .max(8),
});

app.post('/api/ai/study-plan', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = generatePlanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid study plan input.' });
      return;
    }

    const userId = req.dbUserId!;
    const todayIso = new Date().toISOString().slice(0, 10);

    const generated = await generateStudyPlanWithAI({
      title: parsed.data.title,
      subjects: parsed.data.subjects,
      dailyHours: parsed.data.dailyHours,
      todayIso,
    });

    const [plan] = await db
      .insert(studyPlans)
      .values({
        userId,
        title: parsed.data.title,
        subjectsJson: parsed.data.subjects,
        dailyHours: parsed.data.dailyHours,
        overview: generated.overview,
      })
      .returning();

    const taskValues = generated.tasks.slice(0, 30).map((t) => ({
      userId,
      planId: plan.id,
      subject: t.subject,
      topic: t.topic,
      title: t.title,
      description: t.description,
      studyDate: /^\d{4}-\d{2}-\d{2}$/.test(t.studyDate) ? t.studyDate : todayIso,
      durationMinutes: Math.min(Math.max(t.durationMinutes || 45, 15), 120),
      sessionType: t.sessionType,
      completed: false,
    }));

    const insertedTasks =
      taskValues.length > 0
        ? await db.insert(studyTasks).values(taskValues).returning()
        : [];

    res.status(201).json({
      plan: {
        id: plan.id,
        title: plan.title,
        subjects: plan.subjectsJson,
        dailyHours: plan.dailyHours,
        overview: plan.overview,
        createdAt: plan.createdAt.toISOString(),
        tasks: insertedTasks.map((t) => ({
          ...t,
          completedAt: null,
          createdAt: t.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to generate study plan.');
  }
});

const toggleTaskSchema = z.object({
  completed: z.boolean(),
});

app.patch('/api/tasks/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    const parsed = toggleTaskSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: 'Invalid task update.' });
      return;
    }

    const [updated] = await db
      .update(studyTasks)
      .set({
        completed: parsed.data.completed,
        completedAt: parsed.data.completed ? new Date() : null,
      })
      .where(and(eq(studyTasks.id, id), eq(studyTasks.userId, req.dbUserId!)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Study task not found.' });
      return;
    }

    res.json({
      task: {
        ...updated,
        completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update task status.');
  }
});

app.delete('/api/plans/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseIdParam(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'Invalid plan ID.' });
      return;
    }
    const deleted = await db
      .delete(studyPlans)
      .where(and(eq(studyPlans.id, id), eq(studyPlans.userId, req.dbUserId!)))
      .returning({ id: studyPlans.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: 'Study plan not found.' });
      return;
    }
    res.json({ deletedId: id });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete study plan.');
  }
});

// ---------------------------------------------------------------------------
// Performance Analytics & AI Suggestions
// ---------------------------------------------------------------------------
async function buildAnalyticsForUser(userId: number): Promise<AnalyticsData> {
  const [quizzesRows, flashcardsRows, tasksRows] = await Promise.all([
    db
      .select()
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, userId))
      .orderBy(asc(quizAttempts.completedAt)),
    db.select().from(flashcards).where(eq(flashcards.userId, userId)),
    db.select().from(studyTasks).where(eq(studyTasks.userId, userId)),
  ]);

  const completedQuizzes = quizzesRows.filter(
    (q) => q.completedAt !== null && q.percentage !== null && q.score !== null,
  );

  const quizHistory = completedQuizzes.map((q) => ({
    id: q.id,
    title: q.title,
    subject: q.subject,
    date: q.completedAt!.toISOString().slice(0, 10),
    score: q.score!,
    total: q.totalQuestions,
    percentage: q.percentage!,
  }));

  const subjectMap = new Map<
    string,
    {
      scores: number[];
      flashcardsKnown: number;
      flashcardsReview: number;
      tasksCompleted: number;
      tasksTotal: number;
    }
  >();

  const ensureSubject = (name: string) => {
    const key = name.trim() || 'General Studies';
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        scores: [],
        flashcardsKnown: 0,
        flashcardsReview: 0,
        tasksCompleted: 0,
        tasksTotal: 0,
      });
    }
    return subjectMap.get(key)!;
  };

  completedQuizzes.forEach((q) => {
    ensureSubject(q.subject).scores.push(q.percentage!);
  });

  flashcardsRows.forEach((f) => {
    const bucket = ensureSubject(f.subject);
    if (f.status === 'known') bucket.flashcardsKnown += 1;
    if (f.status === 'review') bucket.flashcardsReview += 1;
  });

  tasksRows.forEach((t) => {
    const bucket = ensureSubject(t.subject);
    bucket.tasksTotal += 1;
    if (t.completed) bucket.tasksCompleted += 1;
  });

  const subjectStats: SubjectStat[] = Array.from(subjectMap.entries()).map(([subject, data]) => {
    const averageScore =
      data.scores.length > 0
        ? Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length)
        : 0;
    const status: SubjectStat['status'] =
      data.scores.length === 0
        ? 'developing'
        : averageScore >= 80
          ? 'strong'
          : averageScore >= 60
            ? 'developing'
            : 'needs_focus';

    return {
      subject,
      averageScore,
      quizCount: data.scores.length,
      flashcardsKnown: data.flashcardsKnown,
      flashcardsReview: data.flashcardsReview,
      tasksCompleted: data.tasksCompleted,
      tasksTotal: data.tasksTotal,
      status,
    };
  });

  subjectStats.sort((a, b) => b.averageScore - a.averageScore);

  const revisionMap = new Map<
    string,
    { topic: string; subject: string; reason: string; count: number }
  >();

  completedQuizzes.forEach((q) => {
    if (!q.answersJson) return;
    q.questionsJson.forEach((question, idx) => {
      if (q.answersJson![idx] !== question.correctIndex) {
        const key = `${q.subject}::${question.topic}`;
        const prev = revisionMap.get(key);
        if (prev) {
          prev.count += 1;
        } else {
          revisionMap.set(key, {
            topic: question.topic,
            subject: q.subject,
            reason: 'Missed in practice quiz',
            count: 1,
          });
        }
      }
    });
  });

  flashcardsRows
    .filter((f) => f.status === 'review')
    .forEach((f) => {
      const key = `${f.subject}::${f.topic}`;
      const prev = revisionMap.get(key);
      if (prev) {
        prev.count += 1;
        if (!prev.reason.includes('flashcard')) {
          prev.reason = 'Missed quiz & marked for flashcard revision';
        }
      } else {
        revisionMap.set(key, {
          topic: f.topic,
          subject: f.subject,
          reason: 'Marked Need Revision in flashcards',
          count: 1,
        });
      }
    });

  const topicsNeedingRevision = Array.from(revisionMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const completedTasks = tasksRows.filter((t) => t.completed);
  const minutesPlanned = tasksRows.reduce((acc, t) => acc + t.durationMinutes, 0);
  const minutesCompleted = completedTasks.reduce((acc, t) => acc + t.durationMinutes, 0);

  const strongSubjects = subjectStats
    .filter((s) => s.quizCount > 0 && s.averageScore >= 75)
    .map((s) => s.subject);
  const weakSubjects = subjectStats
    .filter((s) => s.quizCount > 0 && s.averageScore < 65)
    .map((s) => s.subject);

  return {
    quizHistory,
    subjectStats,
    taskStats: {
      total: tasksRows.length,
      completed: completedTasks.length,
      pending: tasksRows.length - completedTasks.length,
      completionPct:
        tasksRows.length > 0 ? Math.round((completedTasks.length / tasksRows.length) * 100) : 0,
      minutesCompleted,
      minutesPlanned,
    },
    topicsNeedingRevision,
    strongSubjects,
    weakSubjects,
  };
}

app.get('/api/analytics', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await buildAnalyticsForUser(req.dbUserId!);
    res.json(analytics);
  } catch (error) {
    handleRouteError(res, error, 'Failed to load performance analytics.');
  }
});

app.post('/api/ai/analytics-insights', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await buildAnalyticsForUser(req.dbUserId!);
    if (
      analytics.quizHistory.length === 0 &&
      analytics.subjectStats.length === 0 &&
      analytics.taskStats.total === 0
    ) {
      res.status(400).json({
        error: 'Complete a quiz, review flashcards, or create a study plan first to generate personalized AI suggestions.',
      });
      return;
    }

    const insights = await generateAnalyticsInsightsWithAI({
      subjectStats: analytics.subjectStats,
      topicsNeedingRevision: analytics.topicsNeedingRevision,
      completionPct: analytics.taskStats.completionPct,
    });
    res.json({ insights });
  } catch (error) {
    handleRouteError(res, error, 'Failed to generate personalized insights.');
  }
});

// ---------------------------------------------------------------------------
// Frontend Serving (Vite Dev Middleware or Production Static Dist)
// ---------------------------------------------------------------------------
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found.' });
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`StudyAI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StudyAI server:', err);
  process.exit(1);
});
