-- 添加播客相关字段到 audio_materials 表
ALTER TABLE audio_materials ADD COLUMN series_id text REFERENCES categories(id);
ALTER TABLE audio_materials ADD COLUMN episode_number integer;
ALTER TABLE audio_materials ADD COLUMN original_filename text;
ALTER TABLE audio_materials ADD COLUMN metadata text;

-- 为新字段创建索引以提高查询性能
CREATE INDEX audio_materials_series_id_idx ON audio_materials(series_id);
CREATE INDEX audio_materials_episode_number_idx ON audio_materials(episode_number);

-- 为training_progress表添加一些有用的字段
ALTER TABLE training_progress ADD COLUMN playback_speed integer DEFAULT 100;
ALTER TABLE training_progress ADD COLUMN total_time_spent integer DEFAULT 0;
ALTER TABLE training_progress ADD COLUMN difficulty_rating integer DEFAULT 0;
ALTER TABLE training_progress ADD COLUMN is_completed boolean DEFAULT false;
ALTER TABLE training_progress ADD COLUMN completed_at text;

-- 为training_sessions表添加一些有用的字段
ALTER TABLE training_sessions ADD COLUMN ab_loop_start integer;
ALTER TABLE training_sessions ADD COLUMN ab_loop_end integer;
ALTER TABLE training_sessions ADD COLUMN subtitles_enabled boolean DEFAULT true;
ALTER TABLE training_sessions ADD COLUMN difficulty_rating integer DEFAULT 0;