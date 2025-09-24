import { NextRequest, NextResponse } from 'next/server';
import { getSeriesList } from '@/lib/db/queries/series';
import { getRequestUserId } from '@/lib/api/user';

export async function GET(request: NextRequest) {
  try {
    const userId = getRequestUserId(request);
    const series = await getSeriesList(userId);
    return NextResponse.json(series);
  } catch (error) {
    console.error('Failed to list series', error);
    return NextResponse.json({ error: '获取系列列表失败' }, { status: 500 });
  }
}
