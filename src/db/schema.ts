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

export const audioMaterials = sqliteTable('audio_materials', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  title: text('title').notNull(),
  description: text('description'),
  r2ObjectKey: text('r2_object_key').notNull(),
  durationSeconds: integer('duration_seconds'),
  transcript: text('transcript'),
  status: text('status').default('processing'), // 'processing' | 'ready' | 'error'
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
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

export const tables = {
  users,
  activationCodes,
  audioMaterials,
  trainingProgress,
};
