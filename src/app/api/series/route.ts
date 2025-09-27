import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getSeriesList } from '@/lib/db/queries/materials';
import { extractPaginationParams } from '@/lib/utils/pagination';

export async function GET(request: NextRequest) {
  try {
    // 认证
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const pagination = extractPaginationParams(request);

    try {
      const result = await getSeriesList(userId, { pagination });
      return NextResponse.json(result);
    } catch (error) {
      // 处理缺失的 user_series_preferences 表
      if (error instanceof Error && /user_series_preferences/i.test(error.message)) {
        console.warn('user_series_preferences table missing; falling back to basic series list');
        const fallback = await getSeriesList(userId, { forceBasicMode: true, pagination });
        return NextResponse.json(fallback);
      }
      throw error;
    }
  } catch (error) {
    console.error('Error in series API:', error);
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: '未知错误' }, { status: 500 });
  }
}
