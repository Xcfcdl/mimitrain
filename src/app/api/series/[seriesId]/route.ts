import { NextRequest, NextResponse } from 'next/server';
import { getSeriesById } from '@/lib/db/queries/series';
import { getRequestUserId } from '@/lib/api/user';

interface Params {
  params: Promise<{
    seriesId: string;
  }>;
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const userId = getRequestUserId(request);
    const { seriesId } = await params;
    const series = await getSeriesById(userId, seriesId);

    if (!series) {
      return NextResponse.json({ error: '系列不存在' }, { status: 404 });
    }

    return NextResponse.json(series);
  } catch (error) {
    console.error('Failed to fetch series detail', error);
    return NextResponse.json({ error: '获取系列详情失败' }, { status: 500 });
  }
}
