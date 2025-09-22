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

// 文件上传记录表
export const fileUploads = sqliteTable('file_uploads', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  originalName: text('original_name').notNull(),
  fileName: text('file_name').notNull(),
  fileSize: integer('file_size').notNull(),
  fileType: text('file_type').notNull(), // 'audio' | 'subtitle' | 'document'
  mimeType: text('mime_type').notNull(),
  r2ObjectKey: text('r2_object_key').notNull(),
  status: text('status').notNull().default('uploading'), // 'uploading' | 'completed' | 'failed'
  errorMessage: text('error_message'),
  metadata: text('metadata'), // JSON string for additional info
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  completedAt: text('completed_at'),
});

// 数据导入导出日志表
export const dataOperationLogs = sqliteTable('data_operation_logs', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  operationType: text('operation_type').notNull(), // 'import' | 'export'
  operationSubtype: text('operation_subtype').notNull(), // 'audio_import' | 'subtitle_import' | 'database_export' | 'file_export'
  status: text('status').notNull().default('pending'), // 'pending' | 'processing' | 'completed' | 'failed'
  totalItems: integer('total_items').default(0),
  processedItems: integer('processed_items').default(0),
  successItems: integer('success_items').default(0),
  failedItems: integer('failed_items').default(0),
  errorMessage: text('error_message'),
  resultData: text('result_data'), // JSON string for operation results
  metadata: text('metadata'), // JSON string for additional info
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  startedAt: text('started_at'),
  completedAt: text('completed_at'),
});

// 播客系列表
export const podcastSeries = sqliteTable('podcast_series', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  author: text('author'),
  language: text('language').notNull().default('ja'),
  totalEpisodes: integer('total_episodes').default(0),
  coverImageR2Key: text('cover_image_r2_key'),
  metadata: text('metadata'), // JSON: {tags, difficulty, etc}
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

// 播客集数表
export const podcastEpisodes = sqliteTable('podcast_episodes', {
  id: text('id').primaryKey(),
  seriesId: text('series_id').notNull().references(() => podcastSeries.id),
  episodeNumber: integer('episode_number').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  audioR2Key: text('audio_r2_key').notNull(),
  transcriptR2Key: text('transcript_r2_key'),
  durationSeconds: integer('duration_seconds'),
  fileSize: integer('file_size'),
  originalFilename: text('original_filename'),
  status: text('status').default('processing'), // 'processing' | 'ready' | 'error'
  metadata: text('metadata'), // JSON: {confidence_scores, etc}
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

// 后台任务队列表
export const taskQueue = sqliteTable('task_queue', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  taskType: text('task_type').notNull(), // 'file_processing' | 'data_export' | 'batch_import' | 'podcast_import'
  taskData: text('task_data').notNull(), // JSON string with task parameters
  status: text('status').notNull().default('pending'), // 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  priority: integer('priority').notNull().default(5), // 1-10, lower number = higher priority
  attempts: integer('attempts').notNull().default(0),
  maxAttempts: integer('max_attempts').notNull().default(3),
  errorMessage: text('error_message'),
  result: text('result'), // JSON string with task results
  scheduledAt: text('scheduled_at').default(sql`CURRENT_TIMESTAMP`),
  startedAt: text('started_at'),
  completedAt: text('completed_at'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// 批量导入模板表
export const importTemplates = sqliteTable('import_templates', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  templateType: text('template_type').notNull(), // 'audio_batch' | 'subtitle_batch' | 'material_metadata'
  templateSchema: text('template_schema').notNull(), // JSON schema definition
  sampleData: text('sample_data'), // JSON sample data
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdBy: text('created_by').notNull().references(() => users.id),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

// 系统配置表
export const systemConfigs = sqliteTable('system_configs', {
  id: text('id').primaryKey(),
  configKey: text('config_key').notNull().unique(),
  configValue: text('config_value').notNull(),
  configType: text('config_type').notNull().default('string'), // 'string' | 'number' | 'boolean' | 'json'
  description: text('description'),
  isEditable: integer('is_editable', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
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
  fileUploads,
  dataOperationLogs,
  podcastSeries,
  podcastEpisodes,
  taskQueue,
  importTemplates,
  systemConfigs,
};
