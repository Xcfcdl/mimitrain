import { createApiHandler } from '@/lib/api/decorators';
import { getSeriesList } from '@/lib/db/queries/series';
import { ResponseBuilder } from '@/lib/api/types';

export const GET = createApiHandler(
  async (request, context) => {
    const userId = request.headers.get('x-user-id')!;

    try {
      const series = await getSeriesList(userId);
      return ResponseBuilder.success(series);
    } catch (error) {
      // 处理缺失的 user_series_preferences 表
      if (error instanceof Error && /user_series_preferences/i.test(error.message)) {
        console.warn('user_series_preferences table missing; falling back to basic series list');
        const fallback = await getSeriesList(userId, { forceBasicMode: true });
        return ResponseBuilder.success(fallback);
      }
      throw error;
    }
  },
  {
    requireAuth: true,
    workerPath: '/api/series',
    cache: {
      keyGenerator: (request) => `series-list:${request.headers.get('x-user-id')}`,
      ttl: 5 * 60 * 1000 // 5分钟缓存
    }
  }
);
