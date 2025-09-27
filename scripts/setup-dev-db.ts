#!/usr/bin/env tsx

import Database from 'better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '../dev.sqlite');
const migrationFolder = path.resolve(__dirname, '../migrations');

console.log(`Setting up development database at: ${dbPath}`);
console.log(`Using migrations from: ${migrationFolder}`);

// Create or open the database
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

console.log('Running migrations...');

try {
  // Run migrations
  migrate(db, { migrationsFolder: migrationFolder });
  console.log('✅ Development database setup complete!');
} catch (error) {
  console.error('❌ Migration failed:', error);
  process.exit(1);
} finally {
  db.close();
}