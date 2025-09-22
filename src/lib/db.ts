import { drizzle } from 'drizzle-orm/d1';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from '@/db/schema';

export function getDb() {
  // 优先从Cloudflare Workers环境获取D1数据库绑定
  const db = (globalThis as any).__DB || globalThis.process?.env?.__DB;

  if (db) {
    // 在Cloudflare Workers环境中
    return drizzle(db, { schema }) as any;
  }

  // 开发环境：使用SQLite数据库
  try {
    // 检查是否是开发环境
    const isDevelopment = process.env.NODE_ENV === 'development';
    const dbPath = process.env.DEV_DB_PATH || './dev.sqlite';

    if (isDevelopment && dbPath) {
      const sqlite = new Database(dbPath);
      return drizzleSqlite(sqlite, { schema }) as any;
    }
  } catch (error) {
    console.error('Failed to initialize development database:', error);
  }

  throw new Error('Database not found. Please configure D1 database or development database.');
}

export * from '@/db/schema';
