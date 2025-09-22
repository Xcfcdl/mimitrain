import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { eq, and, desc, gte, isNotNull } from 'drizzle-orm';
import { trainingProgress, audioMaterials } from '@/db/schema';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const userId = request.headers.get('x-user-id') || 'demo-user-id';

    // 统一为“标准训练材料”：有音频且有字幕
    const allMaterials = await db
      .select()
      .from(audioMaterials)
      .where(isNotNull(audioMaterials.subtitleR2Key));

    const completedMaterials = await db
      .select()
      .from(trainingProgress)
      .innerJoin(
        audioMaterials,
        eq(trainingProgress.materialId, audioMaterials.id)
      )
      .where(
        and(
          eq(trainingProgress.userId, userId),
          isNotNull(audioMaterials.subtitleR2Key),
          gte(trainingProgress.completedLoops, 1)
        )
      );

    const currentSeries = {
      id: 'standard-materials',
      title: '标准训练材料',
      description: '包含音频与字幕的材料集合',
      totalEpisodes: allMaterials.length > 0 ? allMaterials.length : 10,
      progress: completedMaterials.length,
    } as const;

    return NextResponse.json(currentSeries);

  } catch (error) {
    console.error('获取当前系列数据失败:', error);
    return NextResponse.json(
      { error: '获取数据失败' },
      { status: 500 }
    );
  }
}
