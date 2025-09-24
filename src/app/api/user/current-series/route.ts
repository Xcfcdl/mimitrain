import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getSeriesById, getUserCurrentSeries, setUserCurrentSeries } from '@/lib/db/queries/series';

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
  try {
    const userId = getRequestUserId(request);
    const body = await request.json();
    const seriesId = String(body.seriesId ?? '').trim();

    if (!seriesId) {
      return NextResponse.json({ error: 'seriesId 为必填项' }, { status: 400 });
    }

    const series = await getSeriesById(userId, seriesId);
    if (!series) {
      return NextResponse.json({ error: '系列不存在' }, { status: 404 });
    }

    await setUserCurrentSeries(userId, seriesId);

    return NextResponse.json({
      success: true,
      currentSeries: { ...series, isCurrent: true },
    });
  } catch (error) {
    console.error('更新当前系列失败:', error);
    return NextResponse.json({ error: '更新当前系列失败' }, { status: 500 });
  }
}
