import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { updateTrainingProgress } from '@/lib/db/queries/progress';
import { getRequestUserId } from '@/lib/api/user';

const progressPayloadSchema = z.object({
  positionSeconds: z.coerce.number().min(0).optional(),
  completedLoops: z.coerce.number().min(0).optional(),
  notes: z.string().trim().optional().nullable(),
});

interface Params {
  params: Promise<{
    materialId: string;
  }>;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const userId = getRequestUserId(request);
    const rawBody = await request.json();
    const parsed = progressPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: '请求参数无效', details: parsed.error.flatten() }, { status: 400 });
    }

    const { positionSeconds = 0, completedLoops, notes } = parsed.data;
    const { materialId } = await params;

    const progress = await updateTrainingProgress({
      userId,
      materialId,
      positionSeconds,
      completedLoops,
      notes: notes ?? null,
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error('Failed to update progress', error);
    return NextResponse.json({ error: '更新训练进度失败' }, { status: 500 });
  }
}
