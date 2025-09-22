-- Remove legacy podcast tables in favor of unified standard materials
PRAGMA foreign_keys=OFF;

DROP TABLE IF EXISTS podcast_episodes;
DROP TABLE IF EXISTS podcast_series;

PRAGMA foreign_keys=ON;

