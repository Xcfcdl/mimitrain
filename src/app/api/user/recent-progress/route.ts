import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import { trainingProgress, audioMaterials } from '@/db/schema';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const userId = request.headers.get('x-user-id') || 'demo-user-id';

    // 获取用户最近的训练记录
    const recentProgress = await db
      .select({
        id: trainingProgress.id,
        materialId: trainingProgress.materialId,
        lastPlayedPositionSeconds: trainingProgress.lastPlayedPositionSeconds,
        lastTrainedAt: trainingProgress.lastTrainedAt,
        materialTitle: audioMaterials.title,
        materialDuration: audioMaterials.durationSeconds,
      })
      .from(trainingProgress)
      .innerJoin(
        audioMaterials,
        eq(trainingProgress.materialId, audioMaterials.id)
      )
      .where(eq(trainingProgress.userId, userId))
      .orderBy(desc(trainingProgress.lastTrainedAt))
      .limit(5);

    // 格式化返回数据
    const formattedProgress = recentProgress.map((p: {
      id: number
      lastPlayedPositionSeconds: number | null
      lastTrainedAt: string
      materialTitle: string
      materialDuration: number | null
    }) => ({
      id: p.id,
      materialTitle: p.materialTitle,
      seriesTitle: '标准训练材料',
      position: p.lastPlayedPositionSeconds || 0,
      duration: p.materialDuration || 0,
      trainedAt: p.lastTrainedAt,
    }));

    return NextResponse.json(formattedProgress);

  } catch (error) {
    console.error('获取最近进度数据失败:', error);
    return NextResponse.json(
      { error: '获取数据失败' },
      { status: 500 }
    );
  }
}
