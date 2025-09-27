-- 数据库索引优化迁移
-- 创建核心索引以提升查询性能
-- Migration ID: 0013_add_performance_indexes

-- 1. 用户材料查询优化（Dashboard核心查询）
-- 优化按用户和分类查询材料的性能
CREATE INDEX IF NOT EXISTS idx_audio_materials_user_category
ON audio_materials(user_id, category_id, status);

-- 2. 播客系列查询优化（系列列表页核心查询）
-- 优化按系列ID和集数排序查询的性能
CREATE INDEX IF NOT EXISTS idx_audio_materials_series_episode
ON audio_materials(series_id, episode_number)
WHERE series_id IS NOT NULL AND episode_number IS NOT NULL;

-- 3. 训练进度查询优化（训练页核心查询）
-- 优化按用户和材料查询进度的性能
CREATE INDEX IF NOT EXISTS idx_training_progress_user_material
ON training_progress(user_id, material_id);

-- 4. 分类查询优化
-- 优化按类型和名称查询分类的性能
CREATE INDEX IF NOT EXISTS idx_categories_type_name
ON categories(type, name);

-- 5. 材料状态查询优化
-- 优化按状态和难度查询材料的性能
CREATE INDEX IF NOT EXISTS idx_audio_materials_status_difficulty
ON audio_materials(status, difficulty);

-- 6. 字幕片段查询优化
-- 优化按材料ID查询字幕片段的性能
CREATE INDEX IF NOT EXISTS idx_transcript_segments_material
ON transcript_segments(material_id);

-- 7. 字幕时间范围查询优化
-- 优化按材料ID和时间范围查询字幕的性能
CREATE INDEX IF NOT EXISTS idx_transcript_segments_material_time
ON transcript_segments(material_id, start_time);

-- 8. 材料标签查询优化
-- 优化按材料ID查询标签的性能
CREATE INDEX IF NOT EXISTS idx_material_tags_material
ON material_tags(material_id);

-- 9. 标签查询优化
-- 优化按标签ID查询材料的性能
CREATE INDEX IF NOT EXISTS idx_material_tags_tag
ON material_tags(tag_id);

-- 10. 用户会话查询优化
-- 优化按用户查询会话的性能
CREATE INDEX IF NOT EXISTS idx_user_sessions_user
ON user_sessions(user_id);

-- 11. 训练会话查询优化
-- 优化按用户查询训练会话的性能
CREATE INDEX IF NOT EXISTS idx_training_sessions_user
ON training_sessions(user_id);

-- 12. 训练会话模式查询优化
-- 优化按用户和训练模式查询会话的性能
CREATE INDEX IF NOT EXISTS idx_training_sessions_user_mode
ON training_sessions(user_id, training_mode, started_at);

-- 13. 材料创建时间查询优化
-- 优化按创建时间查询材料的性能
CREATE INDEX IF NOT EXISTS idx_audio_materials_created
ON audio_materials(created_at);

-- 14. 训练进度时间查询优化
-- 优化按最后训练时间查询进度的性能
CREATE INDEX IF NOT EXISTS idx_training_progress_last_trained
ON training_progress(last_trained_at);

-- 15. 用户系列偏好查询优化
-- 优化按系列ID查询用户偏好的性能
CREATE INDEX IF NOT EXISTS idx_user_series_preferences_series
ON user_series_preferences(series_id);

-- 16. 文件上传查询优化
-- 优化按用户查询文件上传的性能
CREATE INDEX IF NOT EXISTS idx_file_uploads_user
ON file_uploads(user_id);

-- 17. 文件上传状态查询优化
-- 优化按状态查询文件上传的性能
CREATE INDEX IF NOT EXISTS idx_file_uploads_status
ON file_uploads(status);

-- 18. 数据操作日志查询优化
-- 优化按用户查询操作日志的性能
CREATE INDEX IF NOT EXISTS idx_data_operation_logs_user
ON data_operation_logs(user_id);

-- 19. 任务队列查询优化
-- 优化按用户查询任务队列的性能
CREATE INDEX IF NOT EXISTS idx_task_queue_user
ON task_queue(user_id);

-- 20. 任务队列状态查询优化
-- 优化按状态和优先级查询任务队列的性能
CREATE INDEX IF NOT EXISTS idx_task_queue_status_priority
ON task_queue(status, priority);