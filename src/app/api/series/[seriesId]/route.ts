import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getSeriesById } from '@/lib/db/queries/materials';
import { getDb } from '@/lib/db';
import { count, eq, sum } from 'drizzle-orm';
import { audioMaterials, categories } from '@/db/schema';
import type { SeriesDetail } from '@/types/series';

interface Params {
  params: Promise<{
    seriesId: string;
  }>;
}

function isPreferenceTableMissing(error: unknown) {
  return error instanceof Error && /user_series_preferences/i.test(error.message);
}

async function buildSeriesDetailWithoutPreference(seriesId: string): Promise<SeriesDetail | null> {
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

  return {
    id: seriesRow.id,
    title: seriesRow.title ?? '未命名系列',
    description: seriesRow.description ?? null,
    createdAt: seriesRow.createdAt ?? null,
    totalMaterials: Number(metrics?.totalMaterials ?? 0),
    totalDurationSeconds: Number(metrics?.totalDurationSeconds ?? 0),
    isCurrent: false,
  } satisfies SeriesDetail;
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const { seriesId } = await params;

    try {
      const series = await getSeriesById(userId, seriesId);

      if (!series) {
        return NextResponse.json({ error: '系列不存在' }, { status: 404 });
      }

      return NextResponse.json(series);
    } catch (error) {
      if (isPreferenceTableMissing(error)) {
        console.warn('user_series_preferences table missing; returning series detail without current flag');
        const fallback = await buildSeriesDetailWithoutPreference(seriesId);
        if (!fallback) {
          return NextResponse.json({ error: '系列不存在' }, { status: 404 });
        }
        return NextResponse.json(fallback);
      }
      throw error;
    }
  } catch (error) {
    console.error('Error in series detail API:', error);
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: '未知错误' }, { status: 500 });
  }
}
