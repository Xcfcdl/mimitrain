import { drizzle } from 'drizzle-orm/d1';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from '@/db/schema';
import path from 'node:path';
import { existsSync } from 'node:fs';

export function getDb() {
  // 从Cloudflare Workers环境获取D1数据库绑定
  const db = (globalThis as any).__DB || globalThis.process?.env?.__DB;

  if (db) {
    // 在Cloudflare Workers环境中
    return drizzle(db, { schema }) as any;
  }

  // 开发环境：使用本地SQLite数据库
  if (process.env.NODE_ENV === 'development' || process.env.DEV_DB_PATH) {
    const dbPath = process.env.DEV_DB_PATH || './dev.sqlite';
    const resolvedPath = path.resolve(dbPath);

    if (!existsSync(resolvedPath)) {
      console.warn(`Development database not found at ${resolvedPath}. Please run migrations first.`);
      throw new Error('Development database not found. Please run "npm run db:migrate" first.');
    }

    try {
      const sqliteDb = new Database(resolvedPath);
      return drizzleSqlite(sqliteDb, { schema });
    } catch (error) {
      console.error('Failed to initialize development database:', error);
      throw new Error('Failed to initialize development database.');
    }
  }

  throw new Error('Database not found. Please configure D1 database.');
}

export * from '@/db/schema';
