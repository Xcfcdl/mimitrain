import { createApiHandler } from '@/lib/api/decorators';
import { getSeriesMaterials } from '@/lib/db/queries/series';
import { ResponseBuilder } from '@/lib/api/types';
import { z } from 'zod';

interface Params {
  params: Promise<{
    seriesId: string;
  }>;
}

const paramsSchema = z.object({
  seriesId: z.string().min(1, '系列ID不能为空')
});

export const GET = createApiHandler(
  async (data, request, context) => {
    const { seriesId } = data;
    const materials = await getSeriesMaterials(seriesId);
    return ResponseBuilder.success(materials);
  },
  {
    requireAuth: true,
    workerPath: (params: any) => `/api/series/${params.seriesId}/materials`,
    validation: {
      params: paramsSchema
    },
    cache: {
      keyGenerator: (request, context) => {
        const userId = request.headers.get('x-user-id');
        return `series-materials:${userId}:${context?.params?.seriesId}`;
      },
      ttl: 10 * 60 * 1000 // 10分钟缓存
    }
  }
);
