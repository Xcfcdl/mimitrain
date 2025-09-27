/**
 * Simplified JLPT data import script
 * Imports audio and full.json subtitle files from datas/打包数据version0.1
 *
 * Usage:
 *  npx tsx scripts/import-jlpt-data.ts --dry-run
 *  npx tsx scripts/import-jlpt-data.ts --commit
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_DIR = path.join(__dirname, '..', 'datas', '打包数据version0.1');
const DB_PATH = path.join(__dirname, '..', 'dev.sqlite');

type CliArgs = {
  dryRun?: boolean;
  commit?: boolean;
  limit?: number;
};

type FileInfo = {
  kind: 'audio' | 'subtitle';
  absPath: string;
  relPath: string;
  level: string;
  year: number;
  month: number;
  group: number;
  filename: string;
};

function parseArgs(): CliArgs {
  const args: CliArgs = {};
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === '--dry-run') args.dryRun = true;
    if (arg === '--commit') args.commit = true;
    if (arg.startsWith('--limit=')) args.limit = parseInt(arg.split('=')[1]);
  }
  if (!args.dryRun && !args.commit) args.dryRun = true;
  return args;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir)) {
    const abs = path.join(dir, entry);
    const stat = fs.statSync(abs);
    if (stat.isDirectory()) out.push(...walk(abs));
    else out.push(abs);
  }
  return out;
}

const FILE_RE = /^group_(\d+)_(N[1-4])_(\d{2})-(\d{4})(?:_full)?\.(mp3|json)$/i;

function parseFile(absPath: string): FileInfo | null {
  const filename = path.basename(absPath);
  const m = filename.match(FILE_RE);
  if (!m) return null;
  const group = Number(m[1]);
  const level = m[2].toUpperCase();
  const month = Number(m[3]);
  const year = Number(m[4]);
  const ext = m[5].toLowerCase();
  const kind: 'audio' | 'subtitle' = ext === 'mp3' ? 'audio' : 'subtitle';
  return {
    kind,
    absPath,
    relPath: path.relative(BASE_DIR, absPath).replace(/\\/g, '/'),
    level,
    year,
    month,
    group,
    filename,
  };
}

function getR2Key(info: FileInfo): string {
  const lvl = info.level.toLowerCase();
  const prefix = info.kind === 'audio' ? 'audio' : 'subtitles';
  const fullSuffix = info.kind === 'subtitle' && info.filename.includes('_full.json') ? '_full' : '';
  return `${prefix}/${lvl}/${info.year}/${String(info.month).padStart(2, '0')}/group_${info.group}_${lvl}_${String(info.month).padStart(2, '0')}-${info.year}${fullSuffix}.${info.kind === 'audio' ? 'mp3' : 'json'}`;
}

async function main() {
  const args = parseArgs();

  console.log('📁 Base directory:', BASE_DIR);
  console.log('🗄️  Database:', DB_PATH);
  console.log('📋 Mode:', args.dryRun ? 'DRY RUN' : 'COMMIT');

  if (!fs.existsSync(BASE_DIR)) {
    console.error('❌ Base directory not found:', BASE_DIR);
    process.exit(1);
  }

  // Scan for all files
  const files = walk(BASE_DIR);
  const validFiles = files.map(parseFile).filter(Boolean) as FileInfo[];

  console.log(`📊 Found ${validFiles.length} valid files`);

  // Group by level/year/month/group
  const groups = new Map<string, { audio?: FileInfo; subtitle?: FileInfo }>();

  for (const file of validFiles) {
    const key = `${file.level}-${file.year}-${file.month}-${file.group}`;
    const current = groups.get(key) || {};
    if (file.kind === 'audio') current.audio = file;
    else current.subtitle = file;
    groups.set(key, current);
  }

  console.log(`📦 Found ${groups.size} file groups`);

  // Filter complete groups (audio + subtitle)
  const completeGroups = Array.from(groups.entries()).filter(([_, group]) => group.audio && group.subtitle);

  console.log(`✅ Complete groups: ${completeGroups.length}/${groups.size}`);

  if (args.limit) {
    completeGroups.splice(args.limit);
    console.log(`📏 Limited to ${completeGroups.length} groups`);
  }

  // Connect to database
  const db = new Database(DB_PATH);

  // Create or get categories for each level
  const categories = new Map<string, string>();
  for (const level of ['N1', 'N2', 'N3', 'N4']) {
    const categoryId = `jlpt-${level.toLowerCase()}`;
    categories.set(level, categoryId);

    // Check if category exists
    const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId);
    if (!existing && !args.dryRun) {
      db.prepare('INSERT INTO categories (id, type, name, description) VALUES (?, ?, ?, ?)')
        .run(categoryId, 'jlpt', `JLPT ${level}`, `Japanese Language Proficiency Test Level ${level}`);
      console.log(`📂 Created category: ${categoryId}`);
    }
  }

  let processedCount = 0;

  for (const [key, group] of completeGroups) {
    const [level, yearStr, monthStr, groupStr] = key.split('-');
    const year = parseInt(yearStr);
    const month = parseInt(monthStr);
    const groupNum = parseInt(groupStr);

    const audioFile = group.audio!;
    const subtitleFile = group.subtitle!;

    // Generate material ID
    const materialId = `jlpt-${level.toLowerCase()}-${year}-${month}-${groupNum}`;

    // Get R2 keys
    const audioR2Key = getR2Key(audioFile);
    const subtitleR2Key = getR2Key(subtitleFile);

    const categoryId = categories.get(level)!;

    console.log(`\n🎯 Processing: ${level} ${year}-${month.toString().padStart(2, '0')} group ${groupNum}`);
    console.log(`   📁 Audio: ${audioFile.filename}`);
    console.log(`   📄 Subtitle: ${subtitleFile.filename}`);
    console.log(`   🔑 Audio R2: ${audioR2Key}`);
    console.log(`   🔑 Subtitle R2: ${subtitleR2Key}`);

    if (!args.dryRun) {
      try {
        // Check if material already exists
        const existing = db.prepare('SELECT id FROM audio_materials WHERE id = ?').get(materialId);

        if (existing) {
          console.log(`   ⚠️  Material already exists, skipping...`);
          continue;
        }

        // Insert material
        const result = db.prepare(`
          INSERT INTO audio_materials (
            id, user_id, category_id, title, description,
            r2ObjectKey, subtitleR2Key, difficulty,
            duration_seconds, status, series_id, episode_number,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          materialId,
          'admin-001',
          categoryId,
          `JLPT ${level} ${year}-${month.toString().padStart(2, '0')} Group ${groupNum}`,
          `JLPT ${level} listening practice from ${year}-${month.toString().padStart(2, '0')}`,
          audioR2Key,
          subtitleR2Key,
          level === 'N1' ? 'advanced' : level === 'N2' ? 'intermediate' : level === 'N3' ? 'beginner' : 'beginner',
          0,
          'ready',
          null,
          null,
          new Date().toISOString(),
          new Date().toISOString()
        );

        console.log(`   ✅ Created material: ${materialId}`);
        processedCount++;

      } catch (error) {
        console.error(`   ❌ Error creating material:`, error);
      }
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   📁 Total files found: ${validFiles.length}`);
  console.log(`   📦 Complete groups: ${completeGroups.length}`);
  console.log(`   ✅ Materials processed: ${processedCount}`);

  if (args.dryRun) {
    console.log(`\n💡 Run with --commit to actually create the materials`);
  } else {
    console.log(`\n🎉 Import completed!`);
    console.log(`\n📝 Next steps:`);
    console.log(`   1. Upload audio files to R2 bucket`);
    console.log(`   2. Upload subtitle files to R2 bucket`);
    console.log(`   3. Update material durations if needed`);
  }

  db.close();
}

main().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});