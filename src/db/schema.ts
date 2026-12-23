import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  KeyConcept,
  PlanSubjectInput,
  QuizQuestion,
  SummarySection,
} from '../types.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyMaterials = pgTable('study_materials', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  fileName: text('file_name').notNull(),
  fileType: text('file_type').notNull(),
  fileSize: integer('file_size').notNull(),
  extractedText: text('extracted_text').notNull(),
  wordCount: integer('word_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const summaries = pgTable('summaries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  materialId: integer('material_id')
    .references(() => studyMaterials.id, { onDelete: 'cascade' })
    .notNull(),
  mode: text('mode').notNull(), // 'short' | 'detailed'
  title: text('title').notNull(),
  overview: text('overview').notNull(),
  sectionsJson: jsonb('sections_json').$type<SummarySection[]>().notNull(),
  keyConceptsJson: jsonb('key_concepts_json').$type<KeyConcept[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const flashcards = pgTable('flashcards', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  materialId: integer('material_id')
    .references(() => studyMaterials.id, { onDelete: 'cascade' })
    .notNull(),
  subject: text('subject').notNull(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  topic: text('topic').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'known' | 'review'
  lastReviewedAt: timestamp('last_reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const quizAttempts = pgTable('quiz_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  materialId: integer('material_id')
    .references(() => studyMaterials.id, { onDelete: 'cascade' })
    .notNull(),
  subject: text('subject').notNull(),
  title: text('title').notNull(),
  questionsJson: jsonb('questions_json').$type<QuizQuestion[]>().notNull(),
  answersJson: jsonb('answers_json').$type<number[] | null>(),
  score: integer('score'),
  totalQuestions: integer('total_questions').notNull(),
  percentage: integer('percentage'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyPlans = pgTable('study_plans', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subjectsJson: jsonb('subjects_json').$type<PlanSubjectInput[]>().notNull(),
  dailyHours: integer('daily_hours').notNull().default(2),
  overview: text('overview').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyTasks = pgTable('study_tasks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  planId: integer('plan_id')
    .references(() => studyPlans.id, { onDelete: 'cascade' })
    .notNull(),
  subject: text('subject').notNull(),
  topic: text('topic').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  studyDate: text('study_date').notNull(), // YYYY-MM-DD
  durationMinutes: integer('duration_minutes').notNull().default(45),
  sessionType: text('session_type').notNull().default('study'), // 'study' | 'practice' | 'review' | 'quiz'
  completed: boolean('completed').notNull().default(false),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  materials: many(studyMaterials),
  summaries: many(summaries),
  flashcards: many(flashcards),
  quizzes: many(quizAttempts),
  plans: many(studyPlans),
  tasks: many(studyTasks),
}));

export const studyMaterialsRelations = relations(studyMaterials, ({ one, many }) => ({
  user: one(users, { fields: [studyMaterials.userId], references: [users.id] }),
  summaries: many(summaries),
  flashcards: many(flashcards),
  quizzes: many(quizAttempts),
}));

export const studyPlansRelations = relations(studyPlans, ({ one, many }) => ({
  user: one(users, { fields: [studyPlans.userId], references: [users.id] }),
  tasks: many(studyTasks),
}));
