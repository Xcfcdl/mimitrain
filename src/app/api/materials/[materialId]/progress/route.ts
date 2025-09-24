import { NextRequest, NextResponse } from 'next/server';
import { getTrainingProgressByMaterial } from '@/lib/db/queries/progress';
import { getRequestUserId } from '@/lib/api/user';

interface Params {
  params: Promise<{
    materialId: string;
  }>;
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const userId = getRequestUserId(request);
    const { materialId } = await params;
    const progress = await getTrainingProgressByMaterial(userId, materialId);

    if (!progress) {
      return NextResponse.json({ error: '暂无训练进度' }, { status: 404 });
    }

    return NextResponse.json(progress);
  } catch (error) {
    console.error('Failed to fetch training progress', error);
    return NextResponse.json({ error: '获取训练进度失败' }, { status: 500 });
  }
}
