import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = process.env.DEV_DB_PATH || './dev.sqlite';

// 删除现有数据库文件
if (fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
  console.log('Deleted existing database file');
}

// 创建新的SQLite数据库
const db = new Database(DB_PATH);

// 启用外键约束
db.pragma('foreign_keys = ON');

// 直接创建所有表（基于schema.ts中的表结构）
const createTables = [
  `CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    is_active INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE activation_codes (
    code TEXT PRIMARY KEY,
    is_used INTEGER NOT NULL DEFAULT 0,
    used_by_user_id TEXT,
    used_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    metadata TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE audio_materials (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    r2_object_key TEXT NOT NULL,
    subtitle_r2_key TEXT,
    difficulty TEXT NOT NULL,
    duration_seconds INTEGER,
    status TEXT DEFAULT 'processing',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  )`,

  `CREATE TABLE transcript_segments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    material_id TEXT NOT NULL,
    start_time INTEGER NOT NULL,
    end_time INTEGER NOT NULL,
    text_original TEXT NOT NULL,
    text_translation TEXT,
    word_timings TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES audio_materials(id)
  )`,

  `CREATE TABLE training_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    material_id TEXT NOT NULL,
    last_played_position_seconds INTEGER DEFAULT 0,
    completed_loops INTEGER DEFAULT 0,
    is_completed INTEGER DEFAULT 0,
    notes TEXT,
    last_trained_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (material_id) REFERENCES podcast_episodes(id)
  )`,

  `CREATE TABLE training_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    material_id TEXT NOT NULL,
    training_mode TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL,
    completion_rate INTEGER DEFAULT 0,
    playback_speed INTEGER DEFAULT 100,
    loops_completed INTEGER DEFAULT 0,
    notes TEXT,
    started_at TEXT DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (material_id) REFERENCES podcast_episodes(id)
  )`,

  `CREATE TABLE user_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    user_agent TEXT,
    ip_address TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    last_accessed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`,

  `CREATE TABLE material_tags (
    id TEXT PRIMARY KEY,
    material_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES audio_materials(id),
    FOREIGN KEY (tag_id) REFERENCES tags(id)
  )`,

  `CREATE TABLE podcast_series (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    author TEXT,
    language TEXT NOT NULL DEFAULT 'ja',
    total_episodes INTEGER DEFAULT 0,
    cover_image_r2_key TEXT,
    metadata TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE podcast_episodes (
    id TEXT PRIMARY KEY,
    series_id TEXT NOT NULL,
    episode_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    audio_r2_key TEXT NOT NULL,
    transcript_r2_key TEXT,
    duration_seconds INTEGER,
    file_size INTEGER,
    original_filename TEXT,
    status TEXT DEFAULT 'processing',
    metadata TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (series_id) REFERENCES podcast_series(id)
  )`,

  `CREATE TABLE file_uploads (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    original_name TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    file_type TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    r2_object_key TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'uploading',
    error_message TEXT,
    metadata TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`,

  `CREATE TABLE data_operation_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    operation_type TEXT NOT NULL,
    operation_subtype TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    total_items INTEGER DEFAULT 0,
    processed_items INTEGER DEFAULT 0,
    success_items INTEGER DEFAULT 0,
    failed_items INTEGER DEFAULT 0,
    error_message TEXT,
    result_data TEXT,
    metadata TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    started_at TEXT,
    completed_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`,

  `CREATE TABLE task_queue (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    task_type TEXT NOT NULL,
    task_data TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    priority INTEGER NOT NULL DEFAULT 5,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    error_message TEXT,
    result TEXT,
    scheduled_at TEXT DEFAULT CURRENT_TIMESTAMP,
    started_at TEXT,
    completed_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`,

  `CREATE TABLE import_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    template_type TEXT NOT NULL,
    template_schema TEXT NOT NULL,
    sample_data TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
  )`,

  `CREATE TABLE system_configs (
    id TEXT PRIMARY KEY,
    config_key TEXT NOT NULL UNIQUE,
    config_value TEXT NOT NULL,
    config_type TEXT NOT NULL DEFAULT 'string',
    description TEXT,
    is_editable INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`
];

// 创建所有表
for (const createTable of createTables) {
  try {
    db.exec(createTable);
    console.log('Created table successfully');
  } catch (error) {
    console.error('Error creating table:', error);
    console.error('SQL:', createTable);
    process.exit(1);
  }
}

// 插入示例数据
const insertSampleData = [
  // 插入示例用户
  `INSERT INTO users (id, email, password_hash, role, is_active) VALUES
    ('demo-user-id', 'demo@example.com', '$2a$10$K7L/v8pQJ5K2Q9lJz8q6zO7j7Q8x9z0A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P', 'member', 1)`,

  // 插入示例播客系列
  `INSERT INTO podcast_series (id, title, description, author, language, total_episodes) VALUES
    ('sample-series-id', 'Miku日语播客', '初学者友好的日语听力训练系列', 'Miku', 'ja', 10),
    ('series-2', '日常日语对话', '实用日常会话训练', 'NHK', 'ja', 15),
    ('series-3', '商务日语', '职场日语沟通技巧', 'Japan Business', 'ja', 8)`,

  // 插入示例播客集数
  `INSERT INTO podcast_episodes (id, series_id, episode_number, title, description, audio_r2_key, duration_seconds, original_filename, status) VALUES
    ('episode-1', 'sample-series-id', 1, '第一课：问候语', '学习基本的日语问候语', 'podcasts/ep1.mp3', 300, 'lesson1.mp3', 'ready'),
    ('episode-2', 'sample-series-id', 2, '第二课：自我介绍', '学习如何用日语自我介绍', 'podcasts/ep2.mp3', 450, 'lesson2.mp3', 'ready'),
    ('episode-3', 'sample-series-id', 3, '第三课：数字和时间', '学习日语数字表达', 'podcasts/ep3.mp3', 600, 'lesson3.mp3', 'ready'),
    ('episode-4', 'series-2', 1, '日常对话：购物', '购物场景的日语对话', 'podcasts/shopping.mp3', 420, 'shopping.mp3', 'ready'),
    ('episode-5', 'series-3', 1, '商务会议', '商务会议用语', 'podcasts/meeting.mp3', 720, 'meeting.mp3', 'ready')`,

  // 插入示例训练进度
  `INSERT INTO training_progress (user_id, material_id, last_played_position_seconds, completed_loops, is_completed, notes, last_trained_at) VALUES
    ('demo-user-id', 'episode-1', 120, 2, 1, '已完成第一课，掌握了基本问候语', '2025-01-22T10:00:00Z'),
    ('demo-user-id', 'episode-2', 300, 1, 0, '正在进行中，需要多练习自我介绍', '2025-01-22T15:30:00Z'),
    ('demo-user-id', 'episode-4', 200, 1, 1, '购物对话已完成', '2025-01-21T14:00:00Z')`,

  // 插入示例训练会话
  `INSERT INTO training_sessions (id, user_id, material_id, training_mode, duration_seconds, completion_rate, playback_speed, loops_completed, notes, started_at, completed_at) VALUES
    ('session-1', 'demo-user-id', 'episode-1', 'listening', 600, 100, 100, 3, '听力训练完成', '2025-01-22T09:00:00Z', '2025-01-22T10:00:00Z'),
    ('session-2', 'demo-user-id', 'episode-2', 'shadowing', 450, 75, 120, 2, '跟读训练，速度1.2倍', '2025-01-22T14:30:00Z', '2025-01-22T15:30:00Z'),
    ('session-3', 'demo-user-id', 'episode-4', 'listening', 420, 100, 100, 2, '购物对话听力训练', '2025-01-21T13:00:00Z', '2025-01-21T14:00:00Z')`,

  // 插入示例分类
  `INSERT INTO categories (id, type, name, description) VALUES
    ('cat-1', 'podcast', 'Miku播客', 'Miku日语播客系列'),
    ('cat-2', 'jlpt', 'N5水平', '日语能力考试N5级别内容')`,

  // 插入示例标签
  `INSERT INTO tags (id, name, description, color) VALUES
    ('tag-1', '初学者', '适合初学者', '#4CAF50'),
    ('tag-2', '日常会话', '日常对话练习', '#2196F3'),
    ('tag-3', '商务', '商务日语', '#FF9800')`
];

// 插入示例数据
for (const insert of insertSampleData) {
  try {
    db.exec(insert);
    console.log('Inserted sample data successfully');
  } catch (error) {
    console.error('Error inserting sample data:', error);
    console.error('SQL:', insert);
  }
}

// 关闭数据库连接
db.close();

console.log('Development database initialized successfully!');
console.log('Database location:', DB_PATH);