-- 示例数据插入SQL脚本

-- 插入用户数据
INSERT OR REPLACE INTO users (id, email, password_hash, role, is_active, created_at, updated_at) VALUES
('user-1', 'admin@example.com', '$2a$10$example.hash.for.admin.user', 'super_admin', 1, '2024-01-01T00:00:00Z', '2024-01-01T00:00:00Z'),
('user-2', 'member@example.com', '$2a$10$example.hash.for.member.user', 'member', 1, '2024-01-02T00:00:00Z', '2024-01-02T00:00:00Z');

-- 插入激活码数据
INSERT OR REPLACE INTO activation_codes (code, is_used, used_by_user_id, used_at, created_at) VALUES
('DEMO2024001', 1, 'user-2', '2024-01-02T00:00:00Z', '2024-01-01T00:00:00Z'),
('DEMO2024002', 0, NULL, NULL, '2024-01-01T00:00:00Z');

-- 插入分类数据
INSERT OR REPLACE INTO categories (id, type, name, description, metadata, created_at) VALUES
('cat-jlpt-n5', 'jlpt', 'JLPT N5 真题', '日语能力考试N5级别听力真题', '{"level":"N5","year":2023}', '2024-01-01T00:00:00Z'),
('cat-podcast-news', 'podcast', 'NHK新闻播客', 'NHK日语新闻播客节目', '{"source":"NHK","category":"news"}', '2024-01-01T00:00:00Z'),
('cat-anime-movie', 'movie', '动画电影', '日本动画电影片段', '{"genre":"animation","rating":"G"}', '2024-01-01T00:00:00Z');

-- 插入标签数据
INSERT OR REPLACE INTO tags (id, name, description, color, created_at) VALUES
('tag-beginner', '初级', '适合初学者的内容', '#4CAF50', '2024-01-01T00:00:00Z'),
('tag-daily-conversation', '日常会话', '日常生活对话内容', '#2196F3', '2024-01-01T00:00:00Z'),
('tag-business', '商务日语', '商务场景日语', '#FF9800', '2024-01-01T00:00:00Z'),
('tag-exam-prep', '考试准备', 'JLPT考试准备材料', '#9C27B0', '2024-01-01T00:00:00Z');

-- 插入音频材料数据
INSERT OR REPLACE INTO audio_materials (id, user_id, category_id, title, description, r2_object_key, subtitle_r2_key, difficulty, duration_seconds, status, created_at, updated_at) VALUES
('material-1', 'user-1', 'cat-jlpt-n5', 'JLPT N5 听力练习 - 自我介绍', '基础的自我介绍对话练习', 'audio/jlpt-n5-self-introduction.mp3', 'subtitles/jlpt-n5-self-introduction.json', 'beginner', 120, 'ready', '2024-01-01T00:00:00Z', '2024-01-01T00:00:00Z'),
('material-2', 'user-1', 'cat-podcast-news', 'NHK新闻 - 今日天气预报', '简单的天气预报新闻', 'audio/nhk-weather-forecast.mp3', 'subtitles/nhk-weather-forecast.json', 'intermediate', 180, 'ready', '2024-01-02T00:00:00Z', '2024-01-02T00:00:00Z'),
('material-3', 'user-1', 'cat-anime-movie', '千与千寻 - 经典对话片段', '宫崎骏动画中的经典对话', 'audio/spirited-away-dialogue.mp3', 'subtitles/spirited-away-dialogue.json', 'advanced', 240, 'ready', '2024-01-03T00:00:00Z', '2024-01-03T00:00:00Z');

-- 插入材料标签关联数据
INSERT OR REPLACE INTO material_tags (id, material_id, tag_id, created_at) VALUES
('mt-1', 'material-1', 'tag-beginner', '2024-01-01T00:00:00Z'),
('mt-2', 'material-1', 'tag-daily-conversation', '2024-01-01T00:00:00Z'),
('mt-3', 'material-1', 'tag-exam-prep', '2024-01-01T00:00:00Z'),
('mt-4', 'material-2', 'tag-daily-conversation', '2024-01-02T00:00:00Z'),
('mt-5', 'material-3', 'tag-daily-conversation', '2024-01-03T00:00:00Z');

-- 插入转录片段数据
INSERT OR REPLACE INTO transcript_segments (material_id, start_time, end_time, text_original, text_translation, word_timings, created_at) VALUES
('material-1', 0, 3000, 'はじめまして。', '初次见面。', '[{"word":"はじめまして","start":0,"end":2800}]', '2024-01-01T00:00:00Z'),
('material-1', 3000, 6000, '私の名前は田中です。', '我的名字是田中。', '[{"word":"私の","start":3000,"end":3500},{"word":"名前は","start":3500,"end":4200},{"word":"田中","start":4200,"end":5000},{"word":"です","start":5000,"end":5800}]', '2024-01-01T00:00:00Z'),
('material-2', 0, 4000, '今日の天気は晴れです。', '今天的天气是晴天。', '[{"word":"今日の","start":0,"end":800},{"word":"天気は","start":800,"end":1800},{"word":"晴れ","start":1800,"end":2800},{"word":"です","start":2800,"end":3800}]', '2024-01-02T00:00:00Z');

-- 插入训练进度数据
INSERT OR REPLACE INTO training_progress (user_id, material_id, last_played_position_seconds, completed_loops, notes, last_trained_at) VALUES
('user-2', 'material-1', 45, 3, '自我介绍部分需要多练习', '2024-01-05T10:30:00Z'),
('user-2', 'material-2', 120, 1, '天气词汇比较简单', '2024-01-06T14:20:00Z');

-- 插入用户会话数据
INSERT OR REPLACE INTO user_sessions (id, user_id, token, expires_at, is_active, user_agent, ip_address, created_at, last_accessed_at) VALUES
('session-1', 'user-2', 'demo-session-token-123', '2024-12-31T23:59:59Z', 1, 'Mozilla/5.0 Demo Browser', '127.0.0.1', '2024-01-05T09:00:00Z', '2024-01-06T15:00:00Z');

-- 插入训练会话数据
INSERT OR REPLACE INTO training_sessions (id, user_id, material_id, training_mode, duration_seconds, completion_rate, playback_speed, loops_completed, notes, started_at, completed_at) VALUES
('training-1', 'user-2', 'material-1', 'listening', 300, 85, 100, 2, '听力理解良好', '2024-01-05T10:00:00Z', '2024-01-05T10:05:00Z'),
('training-2', 'user-2', 'material-1', 'shadowing', 420, 70, 80, 3, '跟读练习，语速稍慢', '2024-01-05T10:30:00Z', '2024-01-05T10:37:00Z'),
('training-3', 'user-2', 'material-2', 'listening', 180, 95, 100, 1, '新闻类内容理解很好', '2024-01-06T14:00:00Z', '2024-01-06T14:03:00Z');