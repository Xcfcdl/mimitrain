import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getDb } from '@/lib/db';
import { audioMaterials, trainingProgress, fileUploads } from '@/db/schema';
import { eq, sum, count, sql } from 'drizzle-orm';
import type { UserStats } from '@/types/user';

export async function GET(request: NextRequest) {
  try {
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const db = getDb();

    // 获取用户训练统计
    const [trainingStats] = await db
      .select({
        totalTrainingTime: sum(trainingProgress.totalTimeSpent).mapWith(Number),
        completedMaterials: count(trainingProgress.id),
        currentStreak: sql<number>`COALESCE(MAX(${trainingProgress.completedLoops}), 0)`,
        lastTrainedAt: sql<string>`MAX(${trainingProgress.lastTrainedAt})`,
      })
      .from(trainingProgress)
      .where(eq(trainingProgress.userId, userId));

    // 获取用户上传的材料数量
    const [uploadStats] = await db
      .select({
        totalMaterialsUploaded: count(fileUploads.id),
        storageUsed: sum(fileUploads.fileSize).mapWith(Number),
      })
      .from(fileUploads)
      .where(eq(fileUploads.userId, userId));

    // 设置存储限制 (1GB for regular users, 10GB for admins)
    const storageLimit = 1 * 1024 * 1024 * 1024; // 1GB

    const userStats: UserStats = {
      totalTrainingTime: trainingStats.totalTrainingTime || 0,
      completedMaterials: trainingStats.completedMaterials || 0,
      currentStreak: trainingStats.currentStreak || 0,
      lastTrainedAt: trainingStats.lastTrainedAt || new Date().toISOString(),
      totalMaterialsUploaded: uploadStats.totalMaterialsUploaded || 0,
      storageUsed: uploadStats.storageUsed || 0,
      storageLimit,
    };

    return NextResponse.json(userStats);
  } catch (error) {
    console.error('获取用户统计失败:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取用户统计失败' },
      { status: 500 }
    );
  }
}