-- 添加播客相关字段到 audio_materials 表
ALTER TABLE audio_materials ADD COLUMN series_id text REFERENCES podcast_series(id);
ALTER TABLE audio_materials ADD COLUMN episode_number integer;
ALTER TABLE audio_materials ADD COLUMN original_filename text;
ALTER TABLE audio_materials ADD COLUMN metadata json;

-- 为新字段创建索引以提高查询性能
CREATE INDEX audio_materials_series_id_idx ON audio_materials(series_id);
CREATE INDEX audio_materials_episode_number_idx ON audio_materials(episode_number);

-- 创建一个视图来统一播客数据访问
CREATE VIEW podcast_materials_view AS
SELECT
  pe.id,
  pe.series_id,
  pe.episode_number,
  pe.title,
  pe.description,
  pe.audio_r2_key as r2_object_key,
  pe.transcript_r2_key as subtitle_r2_key,
  pe.duration_seconds,
  pe.file_size,
  pe.original_filename,
  pe.status,
  pe.metadata,
  pe.created_at,
  pe.updated_at,
  ps.title as series_title,
  ps.description as series_description,
  ps.language as series_language,
  'podcast' as material_type
FROM podcast_episodes pe
JOIN podcast_series ps ON pe.series_id = ps.id;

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