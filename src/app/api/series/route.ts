import { NextRequest, NextResponse } from 'next/server';
import { count, eq, isNotNull, sql, sum } from 'drizzle-orm';
import { getSeriesList } from '@/lib/db/queries/series';
import { getRequestUserId } from '@/lib/api/user';
import { getDb } from '@/lib/db';
import { audioMaterials, categories } from '@/db/schema';
import type { SeriesSummary } from '@/types/series';

type SeriesRow = {
  id: string;
  title: string | null;
  description: string | null;
  createdAt: string | null;
};

function isPreferenceTableMissing(error: unknown) {
  return error instanceof Error && /user_series_preferences/i.test(error.message);
}

async function buildSeriesListWithoutPreference(): Promise<SeriesSummary[]> {
  const db = getDb();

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
    if (!row.seriesId) continue;
    statsMap.set(row.seriesId, {
      totalMaterials: Number(row.totalMaterials ?? 0),
      totalDurationSeconds: Number(row.totalDurationSeconds ?? 0),
    });
  }

  const seriesRows: SeriesRow[] = await db
    .select({
      id: categories.id,
      title: categories.name,
      description: categories.description,
      createdAt: categories.createdAt,
    })
    .from(categories)
    .where(eq(categories.type, 'podcast'))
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
      isCurrent: false,
    } satisfies SeriesSummary;
  });
}

export async function GET(request: NextRequest) {
  try {
    const userId = getRequestUserId(request);
    const series = await getSeriesList(userId);
    return NextResponse.json(series);
  } catch (error) {
    if (isPreferenceTableMissing(error)) {
      console.warn('user_series_preferences table missing; falling back to basic series list');
      const fallback = await buildSeriesListWithoutPreference();
      return NextResponse.json(fallback);
    }
    console.error('Failed to list series', error);
    return NextResponse.json({ error: '获取系列列表失败' }, { status: 500 });
  }
}
