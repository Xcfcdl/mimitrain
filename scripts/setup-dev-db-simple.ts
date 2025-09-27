#!/usr/bin/env tsx

import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '../dev.sqlite');
const migrationFolder = path.resolve(__dirname, '../migrations');

console.log(`Setting up development database at: ${dbPath}`);

// Remove existing database if it exists
if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
}

// Create new database
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Get all migration files and sort them
const migrationFiles = fs.readdirSync(migrationFolder)
  .filter(file => file.endsWith('.sql') && !file.includes('_journal'))
  .sort();

console.log(`Found ${migrationFiles.length} migration files to apply...`);

try {
  // Apply each migration in order
  for (const file of migrationFiles) {
    console.log(`Applying migration: ${file}`);
    const filePath = path.join(migrationFolder, file);
    const sql = fs.readFileSync(filePath, 'utf8');

    // Execute the migration
    db.exec(sql);
    console.log(`✅ Applied ${file}`);
  }

  console.log('✅ Development database setup complete!');
  console.log(`Database location: ${dbPath}`);
  console.log(`Database size: ${fs.statSync(dbPath).size} bytes`);
} catch (error) {
  console.error('❌ Migration failed:', error);
  process.exit(1);
} finally {
  db.close();
}