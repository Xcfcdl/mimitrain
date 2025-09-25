import { NextRequest, NextResponse } from 'next/server';
import { count, eq, sum } from 'drizzle-orm';
import { getSeriesById } from '@/lib/db/queries/series';
import { getRequestUserId } from '@/lib/api/user';
import { getDb } from '@/lib/db';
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
  const userId = getRequestUserId(request);
  const { seriesId } = await params;

  const workerUrl =
    process.env.WORKER_URL ||
    process.env.NEXT_PUBLIC_WORKER_URL ||
    process.env.CLOUDFLARE_WORKER_URL;

  // 优先代理到 Cloudflare Worker（D1）
  if (workerUrl) {
    try {
      const base = workerUrl.replace(/\/+$/, '');
      const res = await fetch(`${base}/api/series/${seriesId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        console.warn('Worker /api/series/:id 响应非 2xx：', res.status, text);
        return NextResponse.json({ error: '获取系列详情失败' }, { status: res.status || 502 });
      }

      const data = await res.json();
      return NextResponse.json(data);
    } catch (error) {
      console.warn('代理到 Worker 失败，回退到本地：', error);
      // 继续回退到本地查询
    }
  }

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
    console.error('Failed to fetch series detail', error);
    return NextResponse.json({ error: '获取系列详情失败' }, { status: 500 });
  }
}
