import { eq, sum, count, isNotNull, sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { audioMaterials, categories, userSeriesPreferences } from '@/db/schema';
import type { SeriesDetail, SeriesMaterialSummary, SeriesSummary } from '@/types/series';
import { PaginationParams, PaginatedResponse, calculateOffsetPagination } from '@/lib/utils/pagination';

type SeriesRow = {
  id: string;
  title: string | null;
  description: string | null;
  createdAt: string | null;
};

type SeriesMaterialRow = {
  id: string;
  title: string;
  description: string | null;
  durationSeconds: number | null;
  episodeNumber: number | null;
  subtitleR2Key: string | null;
  difficulty: string | null;
  updatedAt: string | null;
};

function isMissingPreferenceTable(error: unknown) {
  return error instanceof Error && /no such table: user_series_preferences/i.test(error.message);
}

function isMissingColumn(error: unknown, columnName: string) {
  return error instanceof Error && new RegExp(`no such column: .*${columnName}`, 'i').test(error.message);
}

interface GetSeriesListOptions {
  forceBasicMode?: boolean;
  pagination?: PaginationParams;
}

export async function getSeriesList(userId: string, options?: GetSeriesListOptions): Promise<SeriesSummary[] | PaginatedResponse<SeriesSummary>> {
  const db = getDb();

  let preference: { seriesId: string } | undefined;

  // 强制基础模式跳过用户偏好查询
  if (!options?.forceBasicMode) {
    try {
      [preference] = await db
        .select({ seriesId: userSeriesPreferences.seriesId })
        .from(userSeriesPreferences)
        .where(eq(userSeriesPreferences.userId, userId))
        .limit(1);
    } catch (error) {
      if (!isMissingPreferenceTable(error)) {
        throw error;
      }
      console.warn('user_series_preferences table missing; series list will omit current-series status');
      preference = undefined;
    }
  }

  const stats = await db
    .select({
      seriesId: audioMaterials.categoryId,
      totalMaterials: count(audioMaterials.id).as('totalMaterials'),
      totalDurationSeconds: sum(audioMaterials.durationSeconds).as('totalDurationSeconds'),
    })
    .from(audioMaterials)
    .where(isNotNull(audioMaterials.categoryId))
    .groupBy(audioMaterials.categoryId);

  const statsMap = new Map<string, { totalMaterials: number; totalDurationSeconds: number }>();
  for (const row of stats) {
    const totalMaterials = Number(row.totalMaterials ?? 0);
    const totalDurationSeconds = Number(row.totalDurationSeconds ?? 0);
    if (row.seriesId) {
      statsMap.set(row.seriesId, { totalMaterials, totalDurationSeconds });
    }
  }

  // 构建基础查询
  let baseQuery = db
    .select({
      id: categories.id,
      title: categories.name,
      description: categories.description,
      createdAt: categories.createdAt,
    })
    .from(categories)
    .where(eq(categories.type, 'podcast'));

  // 添加分页逻辑
  if (options?.pagination) {
    const { page = 1, limit = 20 } = options.pagination;
    const offset = (page - 1) * limit;

    // 获取总数
    const [countResult] = await db
      .select({ count: count() })
      .from(categories)
      .where(eq(categories.type, 'podcast'));

    const totalItems = Number(countResult.count);

    // 应用分页
    const seriesRows: SeriesRow[] = await baseQuery
      .orderBy(sql`${categories.createdAt} DESC`)
      .limit(limit)
      .offset(offset);

    const seriesData = seriesRows.map((row) => {
      const metrics = statsMap.get(row.id) ?? { totalMaterials: 0, totalDurationSeconds: 0 };
      return {
        id: row.id,
        title: row.title ?? '未命名系列',
        description: row.description ?? null,
        createdAt: row.createdAt ?? null,
        totalMaterials: metrics.totalMaterials,
        totalDurationSeconds: metrics.totalDurationSeconds,
        isCurrent: preference?.seriesId === row.id,
      } satisfies SeriesSummary;
    });

    // 返回分页响应
    return {
      data: seriesData,
      pagination: calculateOffsetPagination(page, limit, totalItems),
    };
  } else {
    // 兼容旧版本，返回数组
    const seriesRows: SeriesRow[] = await baseQuery
      .orderBy(sql`${categories.createdAt} DESC`);

    return seriesRows.map((row) => {
      const metrics = statsMap.get(row.id) ?? { totalMaterials: 0, totalDurationSeconds: 0 };
      return {
        id: row.id,
        title: row.title ?? '未命名系列',
        description: row.description ?? null,
        createdAt: row.createdAt ?? null,
        totalMaterials: metrics.totalMaterials,
        totalDurationSeconds: metrics.totalDurationSeconds,
        isCurrent: preference?.seriesId === row.id,
      } satisfies SeriesSummary;
    });
  }
}

export async function getSeriesById(userId: string, seriesId: string): Promise<SeriesDetail | null> {
  const db = getDb();

  const [seriesRow] = await db
    .select({
      id: categories.id,
      title: categories.name,
      description: categories.description,
      createdAt: categories.createdAt,
    })
    .from(categories)
    .where(eq(categories.id, seriesId))
    .limit(1);

  if (!seriesRow) {
    return null;
  }

  const [metrics] = await db
    .select({
      totalMaterials: count(audioMaterials.id).as('totalMaterials'),
      totalDurationSeconds: sum(audioMaterials.durationSeconds).as('totalDurationSeconds'),
    })
    .from(audioMaterials)
    .where(eq(audioMaterials.categoryId, seriesId));

  let preference: { seriesId: string } | undefined;
  try {
    [preference] = await db
      .select({ seriesId: userSeriesPreferences.seriesId })
      .from(userSeriesPreferences)
      .where(eq(userSeriesPreferences.userId, userId))
      .limit(1);
  } catch (error) {
    if (!isMissingPreferenceTable(error)) {
      throw error;
    }
    console.warn('user_series_preferences table missing; series detail will omit current-series status');
    preference = undefined;
  }

  return {
    id: seriesRow.id,
    title: seriesRow.title ?? '未命名系列',
    description: seriesRow.description ?? null,
    createdAt: seriesRow.createdAt ?? null,
    totalMaterials: Number(metrics?.totalMaterials ?? 0),
    totalDurationSeconds: Number(metrics?.totalDurationSeconds ?? 0),
    isCurrent: preference?.seriesId === seriesId,
  } satisfies SeriesDetail;
}

export async function getSeriesMaterials(
  seriesId: string,
  options?: { pagination?: PaginationParams }
): Promise<SeriesMaterialSummary[] | PaginatedResponse<SeriesMaterialSummary>> {
  const db = getDb();

  try {
    // 构建基础查询
    let baseQuery = db
      .select({
        id: audioMaterials.id,
        title: audioMaterials.title,
        description: audioMaterials.description,
        durationSeconds: audioMaterials.durationSeconds,
        episodeNumber: audioMaterials.episodeNumber,
        subtitleR2Key: audioMaterials.subtitleR2Key,
        difficulty: audioMaterials.difficulty,
        updatedAt: audioMaterials.updatedAt,
      })
      .from(audioMaterials)
      .where(eq(audioMaterials.categoryId, seriesId));

    // 添加分页逻辑
    if (options?.pagination) {
      const { page = 1, limit = 20 } = options.pagination;
      const offset = (page - 1) * limit;

      // 获取总数
      const [countResult] = await db
        .select({ count: count() })
        .from(audioMaterials)
        .where(eq(audioMaterials.categoryId, seriesId));

      const totalItems = Number(countResult.count);

      // 应用分页
      const rows: SeriesMaterialRow[] = await baseQuery
        .orderBy(sql`CASE WHEN ${audioMaterials.episodeNumber} IS NULL THEN 1 ELSE 0 END`, audioMaterials.episodeNumber, audioMaterials.createdAt)
        .limit(limit)
        .offset(offset);

      const materialsData = rows.map((row) => ({
        id: row.id,
        title: row.title ?? '未命名材料',
        description: row.description ?? null,
        durationSeconds: row.durationSeconds ?? null,
        episodeNumber: row.episodeNumber ?? null,
        hasTranscript: Boolean(row.subtitleR2Key),
        difficulty: row.difficulty ?? null,
        updatedAt: row.updatedAt ?? null,
      } satisfies SeriesMaterialSummary));

      // 返回分页响应
      return {
        data: materialsData,
        pagination: calculateOffsetPagination(page, limit, totalItems),
      };
    } else {
      // 兼容旧版本，返回数组
      const rows: SeriesMaterialRow[] = await baseQuery
        .orderBy(sql`CASE WHEN ${audioMaterials.episodeNumber} IS NULL THEN 1 ELSE 0 END`, audioMaterials.episodeNumber, audioMaterials.createdAt);

      return rows.map((row) => ({
        id: row.id,
        title: row.title ?? '未命名材料',
        description: row.description ?? null,
        durationSeconds: row.durationSeconds ?? null,
        episodeNumber: row.episodeNumber ?? null,
        hasTranscript: Boolean(row.subtitleR2Key),
        difficulty: row.difficulty ?? null,
        updatedAt: row.updatedAt ?? null,
      } satisfies SeriesMaterialSummary));
    }
  } catch (error) {
    if (!isMissingColumn(error, 'episode_number')) {
      throw error;
    }

    console.warn('audio_materials.episode_number column missing; returning materials without episode info');
    const fallbackRows = await db
      .select({
        id: audioMaterials.id,
        title: audioMaterials.title,
        description: audioMaterials.description,
        durationSeconds: audioMaterials.durationSeconds,
        episodeNumber: sql<number | null>`NULL`,
        subtitleR2Key: audioMaterials.subtitleR2Key,
        difficulty: audioMaterials.difficulty,
        updatedAt: audioMaterials.updatedAt,
      })
      .from(audioMaterials)
      .where(eq(audioMaterials.categoryId, seriesId))
      .orderBy(audioMaterials.createdAt) as SeriesMaterialRow[];

    return fallbackRows.map((row: SeriesMaterialRow) => ({
      id: row.id,
      title: row.title ?? '未命名材料',
      description: row.description ?? null,
      durationSeconds: row.durationSeconds ?? null,
      episodeNumber: row.episodeNumber ?? null,
      hasTranscript: Boolean(row.subtitleR2Key),
      difficulty: row.difficulty ?? null,
      updatedAt: row.updatedAt ?? null,
    } satisfies SeriesMaterialSummary));
  }
}

export async function setUserCurrentSeries(userId: string, seriesId: string) {
  const db = getDb();

  try {
    await db
      .insert(userSeriesPreferences)
      .values({ userId, seriesId, updatedAt: new Date().toISOString() })
      .onConflictDoUpdate({
        target: userSeriesPreferences.userId,
        set: {
          seriesId,
          updatedAt: new Date().toISOString(),
        },
      });
  } catch (error) {
    if (isMissingPreferenceTable(error)) {
      console.warn('user_series_preferences table missing; skipping series preference persistence');
      return;
    }
    throw error;
  }
}

export async function getUserCurrentSeries(userId: string): Promise<SeriesDetail | null> {
  const db = getDb();

  try {
    const [preference] = await db
      .select({ seriesId: userSeriesPreferences.seriesId })
      .from(userSeriesPreferences)
      .where(eq(userSeriesPreferences.userId, userId))
      .limit(1);

    if (!preference?.seriesId) {
      return null;
    }

    return getSeriesById(userId, preference.seriesId);
  } catch (error) {
    if (isMissingPreferenceTable(error)) {
      console.warn('user_series_preferences table missing; returning null current series');
      return null;
    }
    throw error;
  }
}
