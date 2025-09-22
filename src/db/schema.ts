import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('member'), // 'member' | 'super_admin'
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const activationCodes = sqliteTable('activation_codes', {
  code: text('code').primaryKey(),
  isUsed: integer('is_used', { mode: 'boolean' }).notNull().default(false),
  usedByUserId: text('used_by_user_id'),
  usedAt: text('used_at'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  type: text('type').notNull(), // 'jlpt' | 'podcast' | 'movie' | 'vlog' | 'other'
  name: text('name').notNull(),
  description: text('description'),
  metadata: text('metadata'), // JSON string for additional info
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  color: text('color'), // hex color for UI display
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const materialTags = sqliteTable('material_tags', {
  id: text('id').primaryKey(),
  materialId: text('material_id').notNull().references(() => audioMaterials.id),
  tagId: text('tag_id').notNull().references(() => tags.id),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const audioMaterials = sqliteTable('audio_materials', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  categoryId: text('category_id').notNull().references(() => categories.id),
  title: text('title').notNull(),
  description: text('description'),
  r2ObjectKey: text('r2_object_key').notNull(),
  subtitleR2Key: text('subtitle_r2_key'),
  difficulty: text('difficulty').notNull(), // 'beginner' | 'intermediate' | 'advanced'
  durationSeconds: integer('duration_seconds'),
  status: text('status').default('processing'), // 'processing' | 'ready' | 'error'
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const transcriptSegments = sqliteTable('transcript_segments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  materialId: text('material_id').notNull().references(() => audioMaterials.id),
  startTime: integer('start_time').notNull(), // milliseconds
  endTime: integer('end_time').notNull(), // milliseconds
  textOriginal: text('text_original').notNull(),
  textTranslation: text('text_translation'),
  wordTimings: text('word_timings'), // JSON: [{word, start, end}]
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const trainingProgress = sqliteTable('training_progress', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull().references(() => users.id),
  materialId: text('material_id').notNull().references(() => audioMaterials.id),
  lastPlayedPositionSeconds: integer('last_played_position_seconds').default(0),
  completedLoops: integer('completed_loops').default(0),
  notes: text('notes'),
  lastTrainedAt: text('last_trained_at').default(sql`CURRENT_TIMESTAMP`),
});

export const userSessions = sqliteTable('user_sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  token: text('token').notNull().unique(),
  expiresAt: text('expires_at').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  userAgent: text('user_agent'),
  ipAddress: text('ip_address'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  lastAccessedAt: text('last_accessed_at').default(sql`CURRENT_TIMESTAMP`),
});

export const trainingSessions = sqliteTable('training_sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  materialId: text('material_id').notNull().references(() => audioMaterials.id),
  trainingMode: text('training_mode').notNull(), // 'listening' | 'shadowing' | 'dictation'
  durationSeconds: integer('duration_seconds').notNull(),
  completionRate: integer('completion_rate').default(0), // 0-100
  playbackSpeed: integer('playback_speed').default(100), // 50-200 (0.5x-2x)
  loopsCompleted: integer('loops_completed').default(0),
  notes: text('notes'),
  startedAt: text('started_at').default(sql`CURRENT_TIMESTAMP`),
  completedAt: text('completed_at'),
});

export const tables = {
  users,
  activationCodes,
  categories,
  tags,
  materialTags,
  audioMaterials,
  transcriptSegments,
  trainingProgress,
  userSessions,
  trainingSessions,
};
