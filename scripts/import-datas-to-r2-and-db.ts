/**
 * Batch import script for audio + subtitle JSON from datas/打包数据version0.1
 *
 * Usage:
 *  pnpm ts-node scripts/import-datas-to-r2-and-db.ts --level N2 --year 2010 --month 12 --dry-run
 *  pnpm ts-node scripts/import-datas-to-r2-and-db.ts --level N2 --year 2010 --month 12 --commit --limit 10
 *  pnpm ts-node scripts/import-datas-to-r2-and-db.ts --register-only --level N2 --year 2010 --month 12
 *  pnpm ts-node scripts/import-datas-to-r2-and-db.ts --all --dry-run                      // 全量扫描
 *  pnpm ts-node scripts/import-datas-to-r2-and-db.ts --all --commit --limit 20            // 全量导入（限额）
 *  pnpm ts-node scripts/import-datas-to-r2-and-db.ts --all --level N2 --year 2010 --dry-run // 过滤
 *
 * Modes:
 *  --dry-run       Print plan without network calls
 *  --commit        Execute upload/register + refresh-cache
 *  --register-only Skip file upload; infer R2 keys from filenames and only register materials
 *  --all           Scan entire BASE_DIR (datas/打包数据version0.1) recursively
 *
 * Env:
 *  API_BASE=http://localhost:3000            // Next dev server base
 *  ADMIN_TOKEN=Bearer x.y.z                  // Admin JWT for /api/admin/* routes
 *
 * What it does:
 *  - Scan datas/打包数据version0.1/{level}/{year}/{month}/audio & subtitles (or globally with --all)
 *  - Pair files by group (group_k) per level/year/month
 *  - Upload (optional) to Worker via proxy (multipart), or infer R2 keys
 *  - Register materials via /api/admin/podcast/materials (proxy to Worker)
 *  - Trigger /api/admin/refresh-cache to update series/material pages
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type CliArgs = {
  level?: string; // N1..N4
  year?: number;
  month?: number;
  dryRun?: boolean;
  commit?: boolean;
  registerOnly?: boolean;
  limit?: number;
  concurrency?: number;
  all?: boolean;
};

type FileInfo = {
  kind: 'audio' | 'subtitle';
  absPath: string;
  relPath: string;
  level: string; // N2
  year: number;
  month: number;
  group: number;
  filename: string;
};

type RegisterPayload = {
  level: string;
  year: number;
  month: number;
  group: number;
  title: string;
  seriesId: string;
  audioR2Key: string;
  subtitleR2Key?: string | null;
  episodeNumber?: number | null;
  durationSeconds?: number | null;
  tags?: string[];
  categoryId?: string | null;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_DIR = path.resolve(__dirname, '../datas/打包数据version0.1');
const API_BASE = process.env.API_BASE?.replace(/\/+$/, '') || 'http://localhost:3000';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';

function parseArgs(): CliArgs {
  const args: CliArgs = {};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--commit') args.commit = true;
    else if (a === '--register-only') args.registerOnly = true;
    else if (a === '--all') args.all = true;
    else if (a === '--level') args.level = argv[++i];
    else if (a.startsWith('--level=')) args.level = a.split('=')[1];
    else if (a === '--year') args.year = Number(argv[++i]);
    else if (a.startsWith('--year=')) args.year = Number(a.split('=')[1]);
    else if (a === '--month') args.month = Number(argv[++i]);
    else if (a.startsWith('--month=')) args.month = Number(a.split('=')[1]);
    else if (a === '--limit') args.limit = Number(argv[++i]);
    else if (a.startsWith('--limit=')) args.limit = Number(a.split('=')[1]);
    else if (a === '--concurrency') args.concurrency = Number(argv[++i]);
    else if (a.startsWith('--concurrency=')) args.concurrency = Number(a.split('=')[1]);
  }
  // 默认 dry-run
  if (!args.dryRun && !args.commit) args.dryRun = true;
  if (!args.concurrency) args.concurrency = 4;
  // 轻量校验 level 格式（如果提供）
  if (args.level && !/^N[1-4]$/i.test(args.level)) throw new Error('Invalid --level (expected N1..N4)');
  // month/year 如果提供必须是数值
  if (args.year && !Number.isFinite(args.year)) throw new Error('Invalid --year');
  if (args.month && !Number.isFinite(args.month)) throw new Error('Invalid --month');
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

function toR2Key(info: FileInfo): string {
  const lvl = info.level.toLowerCase();
  const prefix = info.kind === 'audio' ? 'audio' : 'subtitles';
  const fullSuffix = info.kind === 'subtitle' && info.filename.includes('_full.json') ? '_full' : '';
  return `${prefix}/${lvl}/${info.year}/${String(info.month).padStart(2, '0')}/group_${info.group}_${lvl}_${String(info.month).padStart(2, '0')}-${info.year}${fullSuffix}.${info.kind === 'audio' ? 'mp3' : 'json'}`;
}

function makeTitle(level: string, year: number, month: number, group: number): string {
  return `${level} ${year}-${String(month).padStart(2, '0')} Group ${group}`;
}
function makeSeriesId(level: string, year: number, month: number): string {
  return `${level.toLowerCase()}_${year}_${String(month).padStart(2, '0')}`;
}

type PairKey = string; // e.g., n2_2010_12_group_1
function pairKey(info: FileInfo): PairKey {
  return `${info.level.toLowerCase()}_${info.year}_${String(info.month).padStart(2, '0')}_group_${info.group}`;
}

async function uploadMultipart(audio?: FileInfo, subtitle?: FileInfo): Promise<{ audioR2Key?: string; subtitleR2Key?: string }> {
  if (!audio && !subtitle) return {};
  const url = `${API_BASE}/api/admin/podcast/upload`;
  const fd = new FormData();
  if (audio) fd.append('audio', new Blob([fs.readFileSync(audio.absPath)]), audio.filename);
  if (subtitle) fd.append('subtitle', new Blob([fs.readFileSync(subtitle.absPath)]), subtitle.filename);
  const meta = {
    level: (audio || subtitle)!.level,
    year: (audio || subtitle)!.year,
    month: (audio || subtitle)!.month,
    group: (audio || subtitle)!.group,
  };
  fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }), 'metadata.json');

  const resp = await fetch(url, {
    method: 'POST',
    headers: ADMIN_TOKEN ? { Authorization: ADMIN_TOKEN } : undefined,
    body: fd,
  } as RequestInit);
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Upload failed ${resp.status}: ${text}`);
  }
  const json = await resp.json() as any;
  return {
    audioR2Key: json?.audioR2Key,
    subtitleR2Key: json?.subtitleR2Key,
  };
}

async function registerMaterial(payload: RegisterPayload): Promise<{ materialId?: string; seriesId?: string }> {
  const url = `${API_BASE}/api/admin/podcast/materials`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(ADMIN_TOKEN ? { Authorization: ADMIN_TOKEN } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Register failed ${resp.status}: ${text}`);
  }
  return resp.json();
}

async function refreshCache(paths: string[], scope: 'page' | 'layout' = 'page') {
  const url = `${API_BASE}/api/admin/refresh-cache`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(ADMIN_TOKEN ? { Authorization: ADMIN_TOKEN } : {}),
    },
    body: JSON.stringify({ paths, scope }),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Refresh-cache failed ${resp.status}: ${text}`);
  }
  return resp.json();
}

function filterInfo(info: FileInfo, args: CliArgs): boolean {
  if (args.level && info.level.toUpperCase() !== args.level.toUpperCase()) return false;
  if (args.year && info.year !== args.year) return false;
  if (args.month && info.month !== args.month) return false;
  return true;
}

async function processPairs(pairs: Map<PairKey, { audio?: FileInfo; subtitle?: FileInfo }>, args: CliArgs) {
  const items = Array.from(pairs.entries())
    .map(([key, pair]) => ({ key, ...pair }))
    .sort((a, b) => {
      const ga = a.audio?.group ?? a.subtitle?.group ?? 0;
      const gb = b.audio?.group ?? b.subtitle?.group ?? 0;
      // 次序按 level/year/month/group 可扩展，这里先按 group
      return ga - gb;
    });

  const total = items.length;
  const limit = args.limit && args.limit > 0 ? Math.min(args.limit, total) : total;
  const selected = items.slice(0, limit);

  console.log(`Found ${total} groups, will process ${selected.length}${args.level ? ` (level=${args.level}` : ''}${args.year ? `, year=${args.year}` : ''}${args.month ? `, month=${args.month}` : ''}${args.level || args.year || args.month ? ')' : ''}`);

  for (const it of selected) {
    const baseInfo = it.audio || it.subtitle!;
    const plan = {
      level: baseInfo.level,
      year: baseInfo.year,
      month: baseInfo.month,
      group: baseInfo.group,
      audioFile: it.audio?.relPath,
      subtitleFile: it.subtitle?.relPath,
      audioR2Key: it.audio ? toR2Key(it.audio) : undefined,
      subtitleR2Key: it.subtitle ? toR2Key(it.subtitle) : undefined,
      title: makeTitle(baseInfo.level, baseInfo.year, baseInfo.month, baseInfo.group),
      seriesId: makeSeriesId(baseInfo.level, baseInfo.year, baseInfo.month),
    };
    console.log(`- ${baseInfo.level} ${baseInfo.year}-${String(baseInfo.month).padStart(2, '0')} Group ${plan.group}:`, plan);
  }

  if (args.dryRun) {
    console.log('Dry-run complete. Use --commit to execute.');
    return;
  }

  if (args.commit) {
    // Concurrency control
    const conc = args.concurrency!;
    let idx = 0;
    async function worker() {
      while (idx < selected.length) {
        const i = idx++;
        const item = selected[i];
        const base = item.audio || item.subtitle!;
        const title = makeTitle(base.level, base.year, base.month, base.group);
        const seriesId = makeSeriesId(base.level, base.year, base.month);

        try {
          let audioR2Key: string | undefined;
          let subtitleR2Key: string | undefined;

          if (args.registerOnly) {
            if (item.audio) audioR2Key = toR2Key(item.audio);
            if (item.subtitle) subtitleR2Key = toR2Key(item.subtitle);
          } else {
            const uploaded = await uploadMultipart(item.audio, item.subtitle);
            audioR2Key = uploaded.audioR2Key ?? (item.audio ? toR2Key(item.audio) : undefined);
            subtitleR2Key = uploaded.subtitleR2Key ?? (item.subtitle ? toR2Key(item.subtitle) : undefined);
          }

          if (!audioR2Key) throw new Error('Missing audioR2Key after upload/derivation');

          const payload: RegisterPayload = {
            level: base.level,
            year: base.year,
            month: base.month,
            group: base.group,
            title,
            seriesId,
            audioR2Key,
            subtitleR2Key: subtitleR2Key ?? null,
            episodeNumber: base.group,
            durationSeconds: null,
            tags: [`jlpt/${base.level.toLowerCase()}`, `test/${base.year}-${String(base.month).padStart(2, '0')}`],
            categoryId: null,
          };

          const res = await registerMaterial(payload);
          console.log(`Registered material ${base.level} ${base.year}-${String(base.month).padStart(2, '0')} group=${base.group}:`, res);

          const paths = ['/series', `/series/${seriesId}`, res.materialId ? `/training/${res.materialId}` : undefined].filter(Boolean) as string[];
          const refresh = await refreshCache(paths, 'page');
          console.log(`Refreshed cache:`, refresh);
        } catch (err: any) {
          console.error(`Error processing ${base.level} ${base.year}-${String(base.month).padStart(2, '0')} group=${base.group}:`, err?.message || err);
        }
      }
    }

    const workers = Array.from({ length: conc }, () => worker());
    await Promise.all(workers);
    console.log('Commit complete.');
  }
}

async function scanSpecific(args: CliArgs) {
  if (!args.level || !args.year || !args.month) throw new Error('scanSpecific requires --level --year --month');
  const subdir = path.join(BASE_DIR, args.level.toUpperCase(), String(args.year), String(args.month).padStart(2, '0'));
  const audioDir = path.join(subdir, 'audio');
  const subtitlesDir = path.join(subdir, 'subtitles');

  if (!fs.existsSync(subdir)) throw new Error(`Not found: ${subdir}`);
  const files: string[] = [];
  if (fs.existsSync(audioDir)) files.push(...walk(audioDir));
  if (fs.existsSync(subtitlesDir)) files.push(...walk(subtitlesDir));

  const pairs = new Map<PairKey, { audio?: FileInfo; subtitle?: FileInfo }>();
  for (const abs of files) {
    const info = parseFile(abs);
    if (!info) continue;
    if (!filterInfo(info, args)) continue;
    const key = pairKey(info);
    const curr = pairs.get(key) || {};
    if (info.kind === 'audio') curr.audio = info;
    else curr.subtitle = info;
    pairs.set(key, curr);
  }

  await processPairs(pairs, args);
}

async function scanAll(args: CliArgs) {
  if (!fs.existsSync(BASE_DIR)) throw new Error(`Not found: ${BASE_DIR}`);
  const files = walk(BASE_DIR);

  const pairs = new Map<PairKey, { audio?: FileInfo; subtitle?: FileInfo }>();
  for (const abs of files) {
    const info = parseFile(abs);
    if (!info) continue;
    if (!filterInfo(info, args)) continue;
    const key = pairKey(info);
    const curr = pairs.get(key) || {};
    if (info.kind === 'audio') curr.audio = info;
    else curr.subtitle = info;
    pairs.set(key, curr);
  }

  await processPairs(pairs, args);
}

async function main() {
  const args = parseArgs();
  const isSpecific = !!(args.level && args.year && args.month);
  if (isSpecific && args.all) {
    console.warn('Both specific and --all provided. Proceeding with specific scan.');
  }

  if (isSpecific) {
    await scanSpecific(args);
  } else {
    // 默认走全量扫描（支持过滤）
    args.all = true;
    await scanAll(args);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});