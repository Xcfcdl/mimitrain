import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import { trainingProgress, podcastEpisodes, podcastSeries } from '@/db/schema';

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
        episodeTitle: podcastEpisodes.title,
        episodeDuration: podcastEpisodes.durationSeconds,
        seriesTitle: podcastSeries.title,
      })
      .from(trainingProgress)
      .innerJoin(
        podcastEpisodes,
        eq(trainingProgress.materialId, podcastEpisodes.id)
      )
      .innerJoin(
        podcastSeries,
        eq(podcastEpisodes.seriesId, podcastSeries.id)
      )
      .where(eq(trainingProgress.userId, userId))
      .orderBy(desc(trainingProgress.lastTrainedAt))
      .limit(5);

    // 格式化返回数据
    const formattedProgress = recentProgress.map((progress: {
      id: number
      episodeTitle: string
      seriesTitle: string
      lastPlayedPositionSeconds: number | null
      episodeDuration: number | null
      lastTrainedAt: string
    }) => ({
      id: progress.id,
      materialTitle: progress.episodeTitle,
      seriesTitle: progress.seriesTitle,
      position: progress.lastPlayedPositionSeconds || 0,
      duration: progress.episodeDuration || 0,
      trainedAt: progress.lastTrainedAt,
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
