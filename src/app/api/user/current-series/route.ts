import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRequestUserId } from '@/lib/api/user';
import { getSeriesById, getUserCurrentSeries, setUserCurrentSeries } from '@/lib/db/queries/materials';
import type { SeriesDetail } from '@/types/series';

const setCurrentSeriesSchema = z.object({
  seriesId: z.string().trim().min(1, 'seriesId 为必填项'),
});

function isPreferenceTableMissing(error: unknown) {
  return error instanceof Error && /user_series_preferences/i.test(error.message);
}

export async function GET(request: NextRequest) {
  try {
    const userId = getRequestUserId(request);
    const currentSeries = await getUserCurrentSeries(userId);
    return NextResponse.json(currentSeries);
  } catch (error) {
    console.error('获取当前系列数据失败:', error);
    return NextResponse.json(
      { error: '获取数据失败' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  let series: SeriesDetail | null = null;
  try {
    const userId = getRequestUserId(request);
    const rawBody = await request.json();
    const parsed = setCurrentSeriesSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json({ error: 'seriesId 为必填项' }, { status: 400 });
    }

    const { seriesId } = parsed.data;

    series = await getSeriesById(userId, seriesId);
    if (!series) {
      return NextResponse.json({ error: '系列不存在' }, { status: 404 });
    }

    await setUserCurrentSeries(userId, seriesId);

    return NextResponse.json({
      success: true,
      currentSeries: { ...series, isCurrent: true },
    });
  } catch (error) {
    if (isPreferenceTableMissing(error) && series) {
      console.warn('user_series_preferences table missing; skipping persistence but returning current series');
      return NextResponse.json({
        success: true,
        currentSeries: { ...series, isCurrent: true },
      });
    }
    console.error('更新当前系列失败:', error);
    return NextResponse.json({ error: '更新当前系列失败' }, { status: 500 });
  }
}
