#!/usr/bin/env tsx

import Database from 'better-sqlite3';
import path from 'node:path';
import { existsSync } from 'node:fs';

interface Options {
  dbPath: string;
  defaultUserId: string;
  dryRun: boolean;
}

interface PodcastSeriesRow {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  language: string | null;
  total_episodes: number | null;
  cover_image_r2_key: string | null;
  metadata: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface PodcastEpisodeRow {
  id: string;
  series_id: string;
  episode_number: number | null;
  title: string;
  description: string | null;
  audio_r2_key: string;
  transcript_r2_key: string | null;
  duration_seconds: number | null;
  file_size: number | null;
  original_filename: string | null;
  status: string | null;
  metadata: string | null;
  created_at: string | null;
  updated_at: string | null;
}

function parseArgs(): Options {
  const args = process.argv.slice(2);
  let dbPath = 'dev.sqlite';
  let defaultUserId = 'demo-user-id';
  let dryRun = false;

  for (const arg of args) {
    if (arg.startsWith('--db=')) {
      dbPath = arg.slice('--db='.length);
    } else if (arg.startsWith('--user=')) {
      defaultUserId = arg.slice('--user='.length);
    } else if (arg === '--dry-run') {
      dryRun = true;
    }
  }

  const resolved = path.resolve(dbPath);
  if (!existsSync(resolved)) {
    throw new Error(`Database file not found: ${resolved}`);
  }

  return { dbPath: resolved, defaultUserId, dryRun };
}

function ensureColumn(db: Database.Database, table: string, column: string, definition: string) {
  const pragma = db.prepare(`PRAGMA table_info(${table})`).all();
  const exists = pragma.some((row: any) => row.name === column);
  if (!exists) {
    db.prepare(`ALTER TABLE ${table} ADD COLUMN ${definition}`).run();
    console.log(`• Added column ${table}.${column}`);
  }
}

function ensurePodcastTables(db: Database.Database) {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  const hasSeries = tables.some((row: any) => row.name === 'podcast_series');
  const hasEpisodes = tables.some((row: any) => row.name === 'podcast_episodes');
  if (!hasSeries || !hasEpisodes) {
    throw new Error('Missing legacy tables podcast_series/podcast_episodes, nothing to migrate.');
  }
}

function migrateCategories(db: Database.Database, seriesRows: PodcastSeriesRow[], dryRun: boolean) {
  const insert = db.prepare(`
    INSERT INTO categories (id, type, name, description, metadata, created_at)
    VALUES (@id, 'podcast', @name, @description, @metadata, @created_at)
    ON CONFLICT(id) DO UPDATE SET
      type='podcast',
      name=excluded.name,
      description=excluded.description,
      metadata=excluded.metadata,
      created_at=coalesce(categories.created_at, excluded.created_at)
  `);

  let inserted = 0;
  for (const row of seriesRows) {
    const payload = {
      id: row.id,
      name: row.title,
      description: row.description ?? row.author ?? null,
      metadata: row.metadata ?? null,
      created_at: row.created_at ?? new Date().toISOString(),
    };

    if (!dryRun) {
      insert.run(payload);
    }
    inserted += 1;
  }
  console.log(`• Migrated ${inserted} podcast_series -> categories`);
}

function deriveDifficulty(metadata: string | null): string {
  if (!metadata) return 'beginner';
  try {
    const parsed = JSON.parse(metadata);
    if (typeof parsed?.difficulty === 'string') {
      return parsed.difficulty;
    }
  } catch (error) {
    // ignore parse error
  }
  return 'beginner';
}

function migrateEpisodes(db: Database.Database, episodeRows: PodcastEpisodeRow[], defaultUserId: string, dryRun: boolean) {
  const insert = db.prepare(`
    INSERT INTO audio_materials (
      id,
      user_id,
      category_id,
      title,
      description,
      r2_object_key,
      subtitle_r2_key,
      difficulty,
      duration_seconds,
      status,
      created_at,
      updated_at,
      series_id,
      episode_number,
      original_filename,
      metadata
    ) VALUES (
      @id,
      @user_id,
      @category_id,
      @title,
      @description,
      @r2_object_key,
      @subtitle_r2_key,
      @difficulty,
      @duration_seconds,
      @status,
      @created_at,
      @updated_at,
      @series_id,
      @episode_number,
      @original_filename,
      @metadata
    )
    ON CONFLICT(id) DO UPDATE SET
      user_id=excluded.user_id,
      category_id=excluded.category_id,
      title=excluded.title,
      description=excluded.description,
      r2_object_key=excluded.r2_object_key,
      subtitle_r2_key=excluded.subtitle_r2_key,
      difficulty=excluded.difficulty,
      duration_seconds=excluded.duration_seconds,
      status=excluded.status,
      updated_at=excluded.updated_at,
      series_id=excluded.series_id,
      episode_number=excluded.episode_number,
      original_filename=excluded.original_filename,
      metadata=excluded.metadata
  `);

  let inserted = 0;
  for (const row of episodeRows) {
    const metadata = row.metadata ?? null;
    const difficulty = deriveDifficulty(metadata);
    const payload = {
      id: row.id,
      user_id: defaultUserId,
      category_id: row.series_id,
      title: row.title,
      description: row.description,
      r2_object_key: row.audio_r2_key,
      subtitle_r2_key: row.transcript_r2_key,
      difficulty,
      duration_seconds: row.duration_seconds ?? null,
      status: row.status ?? 'ready',
      created_at: row.created_at ?? new Date().toISOString(),
      updated_at: row.updated_at ?? new Date().toISOString(),
      series_id: row.series_id,
      episode_number: row.episode_number ?? null,
      original_filename: row.original_filename ?? null,
      metadata,
    };

    if (!dryRun) {
      insert.run(payload);
    }
    inserted += 1;
  }
  console.log(`• Migrated ${inserted} podcast_episodes -> audio_materials`);
}

function main() {
  const options = parseArgs();
  const db = new Database(options.dbPath);

  console.log(`Using database: ${options.dbPath}`);
  console.log(`Default userId for migrated materials: ${options.defaultUserId}`);
  if (options.dryRun) {
    console.log('DRY RUN enabled – no changes will be written.');
  }

  ensurePodcastTables(db);

  db.pragma('foreign_keys = ON');

  const migrate = db.transaction(() => {
    ensureColumn(db, 'audio_materials', 'series_id', 'TEXT');
    ensureColumn(db, 'audio_materials', 'episode_number', 'INTEGER');
    ensureColumn(db, 'audio_materials', 'original_filename', 'TEXT');
    ensureColumn(db, 'audio_materials', 'metadata', 'TEXT');

    const podcastSeries: PodcastSeriesRow[] = db.prepare(
      `SELECT * FROM podcast_series`
    ).all() as PodcastSeriesRow[];
    const podcastEpisodes: PodcastEpisodeRow[] = db.prepare(
      `SELECT * FROM podcast_episodes`
    ).all() as PodcastEpisodeRow[];

    migrateCategories(db, podcastSeries, options.dryRun);
    migrateEpisodes(db, podcastEpisodes, options.defaultUserId, options.dryRun);
  });

  migrate();
  console.log('Migration completed.');
}

main();
