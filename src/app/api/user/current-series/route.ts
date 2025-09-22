import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { trainingProgress, podcastEpisodes, podcastSeries } from '@/db/schema';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const userId = request.headers.get('x-user-id') || 'demo-user-id';

    // 获取用户最近训练的材料所属的系列
    const recentProgress = await db
      .select({
        seriesId: podcastEpisodes.seriesId,
      })
      .from(trainingProgress)
      .innerJoin(
        podcastEpisodes,
        eq(trainingProgress.materialId, podcastEpisodes.id)
      )
      .where(eq(trainingProgress.userId, userId))
      .orderBy(trainingProgress.lastTrainedAt, 'desc')
      .limit(1);

    let currentSeries = null;

    if (recentProgress.length > 0) {
      const seriesId = recentProgress[0].seriesId;

      // 获取系列详情
      const seriesData = await db
        .select()
        .from(podcastSeries)
        .where(eq(podcastSeries.id, seriesId))
        .limit(1);

      if (seriesData.length > 0) {
        const series = seriesData[0];

        // 计算该系列的进度
        const totalEpisodes = await db
          .select({ count: podcastEpisodes.id })
          .from(podcastEpisodes)
          .where(eq(podcastEpisodes.seriesId, seriesId));

        const completedEpisodes = await db
          .select({ count: trainingProgress.id })
          .from(trainingProgress)
          .innerJoin(
            podcastEpisodes,
            eq(trainingProgress.materialId, podcastEpisodes.id)
          )
          .where(
            and(
              eq(trainingProgress.userId, userId),
              eq(podcastEpisodes.seriesId, seriesId),
              eq(trainingProgress.isCompleted, true)
            )
          );

        const totalCount = Number(totalEpisodes[0]?.count) || 0;
        const completedCount = Number(completedEpisodes[0]?.count) || 0;

        currentSeries = {
          id: series.id,
          title: series.title,
          description: series.description || '',
          totalEpisodes: totalCount > 0 ? totalCount : 10,
          progress: completedCount,
        };
      }
    }

    // 如果没有找到当前系列，返回一个默认的播客系列
    if (!currentSeries) {
      // 获取第一个可用的播客系列
      const defaultSeries = await db
        .select()
        .from(podcastSeries)
        .limit(1);

      if (defaultSeries.length > 0) {
        const series = defaultSeries[0];
        const episodesResult = await db
          .select({ count: podcastEpisodes.id })
          .from(podcastEpisodes)
          .where(eq(podcastEpisodes.seriesId, series.id));

        const episodeCount = Number(episodesResult[0]?.count) || 0;

        currentSeries = {
          id: series.id,
          title: series.title,
          description: series.description || '',
          totalEpisodes: episodeCount > 0 ? episodeCount : 10, // 默认值
          progress: 0,
        };
      } else {
        // 如果没有任何播客系列，返回硬编码的默认值
        currentSeries = {
          id: 'default-series-id',
          title: 'Miku日语播客',
          description: '初学者友好的日语听力训练系列',
          totalEpisodes: 10,
          progress: 0,
        };
      }
    }

    return NextResponse.json(currentSeries);

  } catch (error) {
    console.error('获取当前系列数据失败:', error);
    return NextResponse.json(
      { error: '获取数据失败' },
      { status: 500 }
    );
  }
}