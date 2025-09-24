-- Track each会员当前选择的系列，并保证训练进度可按用户+材料唯一约束
PRAGMA foreign_keys=OFF;

CREATE TABLE IF NOT EXISTS user_series_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  series_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS user_series_preferences_series_id_idx ON user_series_preferences(series_id);

CREATE UNIQUE INDEX IF NOT EXISTS training_progress_user_material_idx ON training_progress(user_id, material_id);

PRAGMA foreign_keys=ON;
