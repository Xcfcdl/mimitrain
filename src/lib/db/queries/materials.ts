import { eq, and, or, like, desc, asc, isNull, isNotNull, sql, count, sum, gte, lte } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { audioMaterials, categories, transcriptSegments, userSeriesPreferences } from '@/db/schema';
import type { MaterialDetail, TranscriptSegmentDTO } from '@/types/materials';
import type { SeriesDetail, SeriesMaterialSummary, SeriesSummary } from '@/types/series';
import { PaginationParams, PaginatedResponse, calculateOffsetPagination } from '@/lib/utils/pagination';

// 统一的数据库类型
type DB = ReturnType<typeof getDb>;

// 材料查询参数
interface MaterialQueryParams {
  categoryId?: string;
  seriesId?: string;
  difficulty?: string;
  search?: string;
  userId?: string;
  status?: string;
}

// 材料创建参数
interface CreateMaterialParams {
  title: string;
  description?: string;
  r2ObjectKey: string;
  subtitleR2Key?: string;
  difficulty: string;
  categoryId: string;
  seriesId?: string;
  episodeNumber?: number;
  durationSeconds?: number;
  userId: string;
  originalFilename?: string;
  metadata?: Record<string, any>;
}

// 材料更新参数
interface UpdateMaterialParams {
  title?: string;
  description?: string;
  r2ObjectKey?: string;
  subtitleR2Key?: string;
  difficulty?: string;
  categoryId?: string;
  seriesId?: string;
  episodeNumber?: number;
  durationSeconds?: number;
  status?: string;
  metadata?: Record<string, any>;
}

type TranscriptSegmentRow = {
  id: number | null;
  startTime: number;
  endTime: number;
  textOriginal: string;
  textTranslation: string | null;
  wordTimings: string | null;
};

// 错误处理辅助函数
function isMissingPreferenceTable(error: unknown) {
  return error instanceof Error && /no such table: user_series_preferences/i.test(error.message);
}

function isMissingColumn(error: unknown, columnName: string) {
  return error instanceof Error && new RegExp(`no such column: .*${columnName}`, 'i').test(error.message);
}

// ==================== 系列管理 ====================

/**
 * 获取系列列表（统一接口）
 */
export async function getSeriesList(
  userId: string,
  options?: {
    forceBasicMode?: boolean;
    pagination?: PaginationParams;
    search?: string;
  }
): Promise<SeriesSummary[] | PaginatedResponse<SeriesSummary>> {
  const db = getDb();

  let preference: { seriesId: string } | undefined;

  // 获取用户当前选择的系列（如果不是强制基础模式）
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

  // 添加搜索条件
  if (options?.search) {
    baseQuery = baseQuery.where(
      or(
        like(categories.name, `%${options.search}%`),
        like(categories.description, `%${options.search}%`)
      )
    );
  }

  // 获取统计信息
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

  // 分页处理
  if (options?.pagination) {
    const { page = 1, limit = 20 } = options.pagination;
    const offset = (page - 1) * limit;

    // 获取总数
    let countQuery = db
      .select({ count: count() })
      .from(categories)
      .where(eq(categories.type, 'podcast'));

    if (options?.search) {
      countQuery = countQuery.where(
        or(
          like(categories.name, `%${options.search}%`),
          like(categories.description, `%${options.search}%`)
        )
      );
    }

    const [countResult] = await countQuery;
    const totalItems = Number(countResult.count);

    // 应用分页
    const seriesRows = await baseQuery
      .orderBy(desc(categories.createdAt))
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
      };
    });

    return {
      data: seriesData,
      pagination: calculateOffsetPagination(page, limit, totalItems),
    };
  } else {
    // 返回数组（兼容旧版本）
    const seriesRows = await baseQuery.orderBy(desc(categories.createdAt));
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
      };
    });
  }
}

/**
 * 获取单个系列详情
 */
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
    .where(and(eq(categories.id, seriesId), eq(categories.type, 'podcast')))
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
  };
}

/**
 * 创建新系列
 */
export async function createSeries(params: {
  name: string;
  description?: string;
  metadata?: Record<string, any>;
}): Promise<SeriesDetail> {
  const db = getDb();
  const { nanoid } = await import('nanoid');

  const id = nanoid();
  await db.insert(categories).values({
    id,
    type: 'podcast',
    name: params.name,
    description: params.description ?? null,
    metadata: params.metadata ? JSON.stringify(params.metadata) : null,
  });

  const detail = await getSeriesById('', id);
  if (!detail) {
    throw new Error('Failed to load series after creation');
  }
  return detail;
}

/**
 * 更新系列
 */
export async function updateSeries(seriesId: string, params: {
  name?: string;
  description?: string;
  metadata?: Record<string, any>;
}): Promise<SeriesDetail> {
  const db = getDb();

  await db
    .update(categories)
    .set({
      name: params.name,
      description: params.description ?? null,
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
    })
    .where(and(eq(categories.id, seriesId), eq(categories.type, 'podcast')));

  const detail = await getSeriesById('', seriesId);
  if (!detail) {
    throw new Error('Series not found after update');
  }
  return detail;
}

/**
 * 删除系列
 */
export async function deleteSeries(seriesId: string): Promise<void> {
  const db = getDb();

  // 删除相关材料
  await db.delete(audioMaterials).where(eq(audioMaterials.categoryId, seriesId));
  // 删除系列
  await db.delete(categories).where(and(eq(categories.id, seriesId), eq(categories.type, 'podcast')));
}

// ==================== 材料管理 ====================

/**
 * 获取系列下的材料列表
 */
export async function getSeriesMaterials(
  seriesId: string,
  options?: {
    pagination?: PaginationParams;
    search?: string;
    difficulty?: string;
  }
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

    // 添加筛选条件
    if (options?.search) {
      baseQuery = baseQuery.where(
        like(audioMaterials.title, `%${options.search}%`)
      );
    }

    if (options?.difficulty) {
      baseQuery = baseQuery.where(eq(audioMaterials.difficulty, options.difficulty));
    }

    // 分页处理
    if (options?.pagination) {
      const { page = 1, limit = 20 } = options.pagination;
      const offset = (page - 1) * limit;

      // 获取总数
      let countQuery = db
        .select({ count: count() })
        .from(audioMaterials)
        .where(eq(audioMaterials.categoryId, seriesId));

      if (options?.search) {
        countQuery = countQuery.where(like(audioMaterials.title, `%${options.search}%`));
      }

      if (options?.difficulty) {
        countQuery = countQuery.where(eq(audioMaterials.difficulty, options.difficulty));
      }

      const [countResult] = await countQuery;
      const totalItems = Number(countResult.count);

      // 应用分页
      const rows = await baseQuery
        .orderBy(
          sql`CASE WHEN ${audioMaterials.episodeNumber} IS NULL THEN 1 ELSE 0 END`,
          audioMaterials.episodeNumber,
          audioMaterials.createdAt
        )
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
      }));

      return {
        data: materialsData,
        pagination: calculateOffsetPagination(page, limit, totalItems),
      };
    } else {
      // 返回数组（兼容旧版本）
      const rows = await baseQuery
        .orderBy(
          sql`CASE WHEN ${audioMaterials.episodeNumber} IS NULL THEN 1 ELSE 0 END`,
          audioMaterials.episodeNumber,
          audioMaterials.createdAt
        );

      return rows.map((row) => ({
        id: row.id,
        title: row.title ?? '未命名材料',
        description: row.description ?? null,
        durationSeconds: row.durationSeconds ?? null,
        episodeNumber: row.episodeNumber ?? null,
        hasTranscript: Boolean(row.subtitleR2Key),
        difficulty: row.difficulty ?? null,
        updatedAt: row.updatedAt ?? null,
      }));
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
      .orderBy(audioMaterials.createdAt);

    return fallbackRows.map((row) => ({
      id: row.id,
      title: row.title ?? '未命名材料',
      description: row.description ?? null,
      durationSeconds: row.durationSeconds ?? null,
      episodeNumber: row.episodeNumber ?? null,
      hasTranscript: Boolean(row.subtitleR2Key),
      difficulty: row.difficulty ?? null,
      updatedAt: row.updatedAt ?? null,
    }));
  }
}

export async function getMaterialById(materialId: string): Promise<MaterialDetail | null> {
  const db = getDb();

  const [row] = await db
    .select({
      id: audioMaterials.id,
      userId: audioMaterials.userId,
      categoryId: audioMaterials.categoryId,
      title: audioMaterials.title,
      description: audioMaterials.description,
      r2ObjectKey: audioMaterials.r2ObjectKey,
      subtitleR2Key: audioMaterials.subtitleR2Key,
      durationSeconds: audioMaterials.durationSeconds,
      difficulty: audioMaterials.difficulty,
      status: audioMaterials.status,
      seriesId: audioMaterials.seriesId,
      episodeNumber: audioMaterials.episodeNumber,
      originalFilename: audioMaterials.originalFilename,
      metadata: audioMaterials.metadata,
      createdAt: audioMaterials.createdAt,
      updatedAt: audioMaterials.updatedAt,
    })
    .from(audioMaterials)
    .where(eq(audioMaterials.id, materialId))
    .limit(1);

  if (!row) {
    return null;
  }

  // 获取分类信息
  const [category] = await db
    .select({
      id: categories.id,
      name: categories.name,
      type: categories.type,
    })
    .from(categories)
    .where(eq(categories.id, row.categoryId))
    .limit(1);

  return {
    ...row,
    category: category ? {
      id: category.id,
      name: category.name,
      type: category.type,
    } : null,
    seriesTitle: category?.name || null,
  } satisfies MaterialDetail;
}

/**
 * 创建新材料
 */
export async function createMaterial(params: CreateMaterialParams): Promise<MaterialDetail> {
  const db = getDb();
  const { nanoid } = await import('nanoid');

  const id = nanoid();
  await db.insert(audioMaterials).values({
    id,
    userId: params.userId,
    categoryId: params.categoryId,
    title: params.title,
    description: params.description ?? null,
    r2ObjectKey: params.r2ObjectKey,
    subtitleR2Key: params.subtitleR2Key ?? null,
    difficulty: params.difficulty,
    durationSeconds: params.durationSeconds ?? null,
    status: 'ready',
    seriesId: params.seriesId,
    episodeNumber: params.episodeNumber ?? null,
    originalFilename: params.originalFilename ?? null,
    metadata: params.metadata ? JSON.stringify(params.metadata) : null,
  });

  const material = await getMaterialById(id);
  if (!material) {
    throw new Error('Failed to load material after creation');
  }
  return material;
}

/**
 * 更新材料
 */
export async function updateMaterial(materialId: string, params: UpdateMaterialParams): Promise<MaterialDetail> {
  const db = getDb();

  const updateData: any = {};
  if (params.title !== undefined) updateData.title = params.title;
  if (params.description !== undefined) updateData.description = params.description ?? null;
  if (params.r2ObjectKey !== undefined) updateData.r2ObjectKey = params.r2ObjectKey;
  if (params.subtitleR2Key !== undefined) updateData.subtitleR2Key = params.subtitleR2Key ?? null;
  if (params.difficulty !== undefined) updateData.difficulty = params.difficulty;
  if (params.categoryId !== undefined) updateData.categoryId = params.categoryId;
  if (params.seriesId !== undefined) {
    updateData.seriesId = params.seriesId;
    updateData.categoryId = params.seriesId; // 同步更新categoryId
  }
  if (params.episodeNumber !== undefined) updateData.episodeNumber = params.episodeNumber ?? null;
  if (params.durationSeconds !== undefined) updateData.durationSeconds = params.durationSeconds ?? null;
  if (params.status !== undefined) updateData.status = params.status;
  if (params.metadata !== undefined) updateData.metadata = params.metadata ? JSON.stringify(params.metadata) : null;

  await db
    .update(audioMaterials)
    .set(updateData)
    .where(eq(audioMaterials.id, materialId));

  const material = await getMaterialById(materialId);
  if (!material) {
    throw new Error('Material not found after update');
  }
  return material;
}

/**
 * 删除材料
 */
export async function deleteMaterial(materialId: string): Promise<void> {
  const db = getDb();
  await db.delete(audioMaterials).where(eq(audioMaterials.id, materialId));
}

/**
 * 获取字幕内容
 */
export async function getTranscriptByMaterialId(materialId: string): Promise<TranscriptSegmentDTO[]> {
  const db = getDb();

  const segments: TranscriptSegmentRow[] = await db
    .select({
      id: transcriptSegments.id,
      startTime: transcriptSegments.startTime,
      endTime: transcriptSegments.endTime,
      textOriginal: transcriptSegments.textOriginal,
      textTranslation: transcriptSegments.textTranslation,
      wordTimings: transcriptSegments.wordTimings,
    })
    .from(transcriptSegments)
    .where(eq(transcriptSegments.materialId, materialId))
    .orderBy(sql`${transcriptSegments.startTime} ASC`);

  return segments.map((segment) => ({
    id: Number(segment.id),
    startTime: segment.startTime,
    endTime: segment.endTime,
    textOriginal: segment.textOriginal,
    textTranslation: segment.textTranslation ?? null,
    wordTimings: segment.wordTimings ? safeParse(segment.wordTimings) : null,
  } satisfies TranscriptSegmentDTO));
}

// ==================== 用户偏好管理 ====================

/**
 * 设置用户当前系列
 */
export async function setUserCurrentSeries(userId: string, seriesId: string): Promise<void> {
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

/**
 * 获取用户当前系列
 */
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

function safeParse(value: string) {
  try {
    return JSON.parse(value);
  } catch (error) {
    console.warn('Failed to parse word timings JSON', error);
    return null;
  }
}
