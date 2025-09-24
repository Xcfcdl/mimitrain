import { NextRequest, NextResponse } from 'next/server';
import { updateTrainingProgress } from '@/lib/db/queries/progress';
import { getRequestUserId } from '@/lib/api/user';

interface Params {
  params: {
    materialId: string;
  };
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const userId = getRequestUserId(request);
    const body = await request.json();
    const positionSeconds = Number(body.positionSeconds ?? 0);
    const completedLoops = body.completedLoops !== undefined ? Number(body.completedLoops) : undefined;
    const notes = body.notes ?? null;

    const progress = await updateTrainingProgress({
      userId,
      materialId: params.materialId,
      positionSeconds,
      completedLoops,
      notes,
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error('Failed to update progress', error);
    return NextResponse.json({ error: '更新训练进度失败' }, { status: 500 });
  }
}
