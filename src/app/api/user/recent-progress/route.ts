import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { eq, desc } from 'drizzle-orm';
import { trainingProgress, audioMaterials, categories } from '@/db/schema';
import { getRequestUserId } from '@/lib/api/user';

type RecentProgressRow = {
  materialId: string;
  lastPlayedPositionSeconds: number | null;
  lastTrainedAt: string | null;
  materialTitle: string | null;
  materialDuration: number | null;
  seriesTitle: string | null;
};

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const userId = getRequestUserId(request);

    // 获取用户最近的训练记录
    const recentProgress: RecentProgressRow[] = await db
      .select({
        materialId: trainingProgress.materialId,
        lastPlayedPositionSeconds: trainingProgress.lastPlayedPositionSeconds,
        lastTrainedAt: trainingProgress.lastTrainedAt,
        materialTitle: audioMaterials.title,
        materialDuration: audioMaterials.durationSeconds,
        seriesTitle: categories.name,
      })
      .from(trainingProgress)
      .innerJoin(
        audioMaterials,
        eq(trainingProgress.materialId, audioMaterials.id)
      )
      .leftJoin(categories, eq(audioMaterials.categoryId, categories.id))
      .where(eq(trainingProgress.userId, userId))
      .orderBy(desc(trainingProgress.lastTrainedAt))
      .limit(5);

    // 格式化返回数据
    const formattedProgress = recentProgress.map((p) => ({
      id: p.materialId,
      materialId: p.materialId,
      materialTitle: p.materialTitle,
      seriesTitle: p.seriesTitle ?? '未分类系列',
      position: Number(p.lastPlayedPositionSeconds ?? 0),
      duration: Number(p.materialDuration ?? 0),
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
