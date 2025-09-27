import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getSeriesMaterials } from '@/lib/db/queries/materials';
import { extractPaginationParams } from '@/lib/utils/pagination';
import { z } from 'zod';

interface Params {
  params: Promise<{
    seriesId: string;
  }>;
}

const paramsSchema = z.object({
  seriesId: z.string().min(1, '系列ID不能为空')
});

export async function GET(request: NextRequest, context: Params) {
  try {
    // 认证
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    // 参数验证
    const { seriesId } = await context.params;
    const validatedParams = paramsSchema.safeParse({ seriesId });
    if (!validatedParams.success) {
      return NextResponse.json(
        { error: '路径参数验证失败', details: validatedParams.error.errors },
        { status: 400 }
      );
    }

    const pagination = extractPaginationParams(request);

    try {
      const materials = await getSeriesMaterials(seriesId, { pagination });
      return NextResponse.json(materials);
    } catch (error) {
      console.error('Error fetching series materials:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error in series materials API:', error);
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: '未知错误' }, { status: 500 });
  }
}
