import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { trainingProgress } from '@/db/schema';

export interface UpdateProgressPayload {
  userId: string;
  materialId: string;
  positionSeconds: number;
  completedLoops?: number;
  notes?: string | null;
}

export interface TrainingProgressDTO {
  userId: string;
  materialId: string;
  lastPlayedPositionSeconds: number;
  completedLoops: number;
  notes: string | null;
  lastTrainedAt: string;
}

export async function getTrainingProgressByMaterial(
  userId: string,
  materialId: string
): Promise<TrainingProgressDTO | null> {
  const db = getDb();

  const [progress] = await db
    .select({
      userId: trainingProgress.userId,
      materialId: trainingProgress.materialId,
      lastPlayedPositionSeconds: trainingProgress.lastPlayedPositionSeconds,
      completedLoops: trainingProgress.completedLoops,
      notes: trainingProgress.notes,
      lastTrainedAt: trainingProgress.lastTrainedAt,
    })
    .from(trainingProgress)
    .where(
      and(eq(trainingProgress.userId, userId), eq(trainingProgress.materialId, materialId))
    )
    .limit(1);

  return progress ?? null;
}

export async function updateTrainingProgress(payload: UpdateProgressPayload): Promise<TrainingProgressDTO> {
  const db = getDb();
  const now = new Date().toISOString();

  const values = {
    userId: payload.userId,
    materialId: payload.materialId,
    lastPlayedPositionSeconds: Math.max(0, Math.round(payload.positionSeconds ?? 0)),
    completedLoops: Math.max(0, payload.completedLoops ?? 0),
    notes: payload.notes ?? null,
    lastTrainedAt: now,
  } satisfies TrainingProgressDTO;

  await db
    .insert(trainingProgress)
    .values(values)
    .onConflictDoUpdate({
      target: [trainingProgress.userId, trainingProgress.materialId],
      set: {
        lastPlayedPositionSeconds: values.lastPlayedPositionSeconds,
        completedLoops: values.completedLoops,
        notes: values.notes,
        lastTrainedAt: now,
      },
    });

  const [saved] = await db
    .select({
      userId: trainingProgress.userId,
      materialId: trainingProgress.materialId,
      lastPlayedPositionSeconds: trainingProgress.lastPlayedPositionSeconds,
      completedLoops: trainingProgress.completedLoops,
      notes: trainingProgress.notes,
      lastTrainedAt: trainingProgress.lastTrainedAt,
    })
    .from(trainingProgress)
    .where(
      and(
        eq(trainingProgress.userId, payload.userId),
        eq(trainingProgress.materialId, payload.materialId)
      )
    )
    .limit(1);

  return saved ?? values;
}
