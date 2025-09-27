import { and, eq, sql, count, sum } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { audioMaterials, categories } from '@/db/schema';
import type { SeriesDetail, SeriesMaterialSummary, SeriesSummary } from '@/types/series';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import type { DrizzleD1Database } from 'drizzle-orm/d1';

type DB = BetterSQLite3Database | DrizzleD1Database;

type SeriesPayload = {
  id?: string;
  name: string;
  description?: string | null;
  metadata?: unknown;
};

type MaterialPayload = {
  id?: string;
  seriesId: string;
  title: string;
  description?: string | null;
  r2ObjectKey: string;
  subtitleR2Key?: string | null;
  difficulty?: string;
  durationSeconds?: number | null;
  status?: string;
  episodeNumber?: number | null;
  userId: string;
  originalFilename?: string | null;
  metadata?: unknown;
};

function toSummary(row: any, statsMap: Map<string, { totalMaterials: number; totalDurationSeconds: number }>): SeriesSummary {
  const metrics = statsMap.get(row.id) ?? { totalMaterials: 0, totalDurationSeconds: 0 };
  return {
    id: row.id,
    title: row.name ?? '未命名系列',
    description: row.description ?? null,
    createdAt: row.createdAt ?? null,
    totalMaterials: metrics.totalMaterials,
    totalDurationSeconds: metrics.totalDurationSeconds,
    isCurrent: false,
  } satisfies SeriesSummary;
}

export async function listPodcastSeries(db: DB): Promise<SeriesSummary[]> {
  const seriesRows = await db
    .select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      createdAt: categories.createdAt,
    })
    .from(categories)
    .where(eq(categories.type, 'podcast'));

  const stats = await db
    .select({
      categoryId: audioMaterials.categoryId,
      totalMaterials: count(audioMaterials.id).as('totalMaterials'),
      totalDurationSeconds: sum(audioMaterials.durationSeconds).as('totalDurationSeconds'),
    })
    .from(audioMaterials)
    .groupBy(audioMaterials.categoryId);

  const statsMap = new Map<string, { totalMaterials: number; totalDurationSeconds: number }>();
  for (const row of stats) {
    if (!row.categoryId) continue;
    statsMap.set(row.categoryId, {
      totalMaterials: Number(row.totalMaterials ?? 0),
      totalDurationSeconds: Number(row.totalDurationSeconds ?? 0),
    });
  }

  return seriesRows.map((row) => toSummary(row, statsMap));
}

export async function getPodcastSeries(db: DB, seriesId: string): Promise<SeriesDetail | null> {
  const [row] = await db
    .select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      createdAt: categories.createdAt,
    })
    .from(categories)
    .where(and(eq(categories.type, 'podcast'), eq(categories.id, seriesId)));

  if (!row) return null;

  const stats = await db
    .select({
      totalMaterials: count(audioMaterials.id).as('totalMaterials'),
      totalDurationSeconds: sum(audioMaterials.durationSeconds).as('totalDurationSeconds'),
    })
    .from(audioMaterials)
    .where(eq(audioMaterials.categoryId, seriesId));

  const totalMaterials = Number(stats[0]?.totalMaterials ?? 0);
  const totalDurationSeconds = Number(stats[0]?.totalDurationSeconds ?? 0);

  return {
    id: row.id,
    title: row.name ?? '未命名系列',
    description: row.description ?? null,
    createdAt: row.createdAt ?? null,
    totalMaterials,
    totalDurationSeconds,
    isCurrent: false,
  } satisfies SeriesDetail;
}

export async function createPodcastSeries(db: DB, payload: SeriesPayload): Promise<SeriesDetail> {
  const id = payload.id ?? nanoid();
  await db.insert(categories).values({
    id,
    type: 'podcast',
    name: payload.name,
    description: payload.description ?? null,
    metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
  });
  const detail = await getPodcastSeries(db, id);
  if (!detail) {
    throw new Error('Failed to load series after creation');
  }
  return detail;
}

export async function updatePodcastSeries(db: DB, seriesId: string, payload: SeriesPayload): Promise<SeriesDetail> {
  await db
    .update(categories)
    .set({
      name: payload.name,
      description: payload.description ?? null,
      metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
    })
    .where(and(eq(categories.id, seriesId), eq(categories.type, 'podcast')));
  const detail = await getPodcastSeries(db, seriesId);
  if (!detail) {
    throw new Error('Series not found after update');
  }
  return detail;
}

export async function deletePodcastSeries(db: DB, seriesId: string): Promise<void> {
  await db.delete(audioMaterials).where(eq(audioMaterials.categoryId, seriesId));
  await db.delete(categories).where(and(eq(categories.id, seriesId), eq(categories.type, 'podcast')));
}

export async function listMaterialsBySeries(db: DB, seriesId: string): Promise<SeriesMaterialSummary[]> {
  const rows = await db
    .select({
      id: audioMaterials.id,
      title: audioMaterials.title,
      description: audioMaterials.description,
      durationSeconds: audioMaterials.durationSeconds,
      episodeNumber: audioMaterials.episodeNumber,
      hasTranscript: sql`CASE WHEN ${audioMaterials.subtitleR2Key} IS NULL THEN 0 ELSE 1 END`.
        mapWith(Number).
        as('hasTranscript'),
      difficulty: audioMaterials.difficulty,
      updatedAt: audioMaterials.updatedAt,
    })
    .from(audioMaterials)
    .where(eq(audioMaterials.categoryId, seriesId))
    .orderBy(sql`CASE WHEN ${audioMaterials.episodeNumber} IS NULL THEN 1 ELSE 0 END`, audioMaterials.episodeNumber, audioMaterials.createdAt);

  return rows.map((row) => ({
    id: row.id,
    title: row.title ?? '未命名材料',
    description: row.description ?? null,
    durationSeconds: row.durationSeconds ?? null,
    episodeNumber: row.episodeNumber ?? null,
    hasTranscript: Boolean(row.hasTranscript),
    difficulty: row.difficulty ?? null,
    updatedAt: row.updatedAt ?? null,
  } satisfies SeriesMaterialSummary));
}

export async function createMaterial(db: DB, payload: MaterialPayload) {
  const id = payload.id ?? nanoid();
  await db.insert(audioMaterials).values({
    id,
    userId: payload.userId,
    categoryId: payload.seriesId,
    title: payload.title,
    description: payload.description ?? null,
    r2ObjectKey: payload.r2ObjectKey,
    subtitleR2Key: payload.subtitleR2Key ?? null,
    difficulty: payload.difficulty ?? 'beginner',
    durationSeconds: payload.durationSeconds ?? null,
    status: payload.status ?? 'ready',
    seriesId: payload.seriesId,
    episodeNumber: payload.episodeNumber ?? null,
    originalFilename: payload.originalFilename ?? null,
    metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
  });
  return getMaterialSummary(db, id);
}

async function getMaterialSummary(db: DB, materialId: string): Promise<SeriesMaterialSummary> {
  const [row] = await db
    .select({
      id: audioMaterials.id,
      title: audioMaterials.title,
      description: audioMaterials.description,
      durationSeconds: audioMaterials.durationSeconds,
      episodeNumber: audioMaterials.episodeNumber,
      hasTranscript: sql`CASE WHEN ${audioMaterials.subtitleR2Key} IS NULL THEN 0 ELSE 1 END`.
        mapWith(Number).
        as('hasTranscript'),
      difficulty: audioMaterials.difficulty,
      updatedAt: audioMaterials.updatedAt,
    })
    .from(audioMaterials)
    .where(eq(audioMaterials.id, materialId));

  if (!row) {
    throw new Error('Material not found');
  }

  return {
    id: row.id,
    title: row.title ?? '未命名材料',
    description: row.description ?? null,
    durationSeconds: row.durationSeconds ?? null,
    episodeNumber: row.episodeNumber ?? null,
    hasTranscript: Boolean(row.hasTranscript),
    difficulty: row.difficulty ?? null,
    updatedAt: row.updatedAt ?? null,
  } satisfies SeriesMaterialSummary;
}

export async function updateMaterial(db: DB, materialId: string, payload: Partial<MaterialPayload>) {
  await db
    .update(audioMaterials)
    .set({
      title: payload.title,
      description: payload.description ?? null,
      r2ObjectKey: payload.r2ObjectKey,
      subtitleR2Key: payload.subtitleR2Key ?? null,
      difficulty: payload.difficulty ?? undefined,
      durationSeconds: payload.durationSeconds ?? null,
      status: payload.status,
      seriesId: payload.seriesId,
      categoryId: payload.seriesId,
      episodeNumber: payload.episodeNumber ?? null,
      originalFilename: payload.originalFilename ?? null,
      metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
    })
    .where(eq(audioMaterials.id, materialId));
  return getMaterialSummary(db, materialId);
}

export async function deleteMaterial(db: DB, materialId: string) {
  await db.delete(audioMaterials).where(eq(audioMaterials.id, materialId));
}
