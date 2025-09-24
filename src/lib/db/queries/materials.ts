import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { audioMaterials, categories, transcriptSegments } from '@/db/schema';
import type { MaterialDetail, TranscriptSegmentDTO } from '@/types/materials';

type TranscriptSegmentRow = {
  id: number | null;
  startTime: number;
  endTime: number;
  textOriginal: string;
  textTranslation: string | null;
  wordTimings: string | null;
};

export async function getMaterialById(materialId: string): Promise<MaterialDetail | null> {
  const db = getDb();

  const [row] = await db
    .select({
      id: audioMaterials.id,
      title: audioMaterials.title,
      description: audioMaterials.description,
      durationSeconds: audioMaterials.durationSeconds,
      difficulty: audioMaterials.difficulty,
      status: audioMaterials.status,
      r2ObjectKey: audioMaterials.r2ObjectKey,
      subtitleR2Key: audioMaterials.subtitleR2Key,
      seriesId: audioMaterials.categoryId,
      seriesTitle: categories.name,
      updatedAt: audioMaterials.updatedAt,
    })
    .from(audioMaterials)
    .leftJoin(categories, eq(audioMaterials.categoryId, categories.id))
    .where(eq(audioMaterials.id, materialId))
    .limit(1);

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? null,
    durationSeconds: row.durationSeconds ?? null,
    difficulty: row.difficulty ?? null,
    status: row.status ?? null,
    r2ObjectKey: row.r2ObjectKey,
    subtitleR2Key: row.subtitleR2Key ?? null,
    seriesId: row.seriesId ?? null,
    seriesTitle: row.seriesTitle ?? null,
    updatedAt: row.updatedAt ?? null,
  } satisfies MaterialDetail;
}

export async function getTranscriptByMaterialId(materialId: string): Promise<TranscriptSegmentDTO[]> {
  const db = getDb();

  const segments: TranscriptSegmentRow[] = await db
    .select({
      id: transcriptSegments.id,
      startTime: transcriptSegments.startTime,
      endTime: transcriptSegments.endTime,
      textOriginal: transcriptSegments.textOriginal,
      textTranslation: transcriptSegments.textTranslation,
      wordTimings: transcriptSegments.wordTimings,
    })
    .from(transcriptSegments)
    .where(eq(transcriptSegments.materialId, materialId))
    .orderBy(sql`${transcriptSegments.startTime} ASC`);

  return segments.map((segment) => ({
    id: Number(segment.id),
    startTime: segment.startTime,
    endTime: segment.endTime,
    textOriginal: segment.textOriginal,
    textTranslation: segment.textTranslation ?? null,
    wordTimings: segment.wordTimings ? safeParse(segment.wordTimings) : null,
  } satisfies TranscriptSegmentDTO));
}

function safeParse(value: string) {
  try {
    return JSON.parse(value);
  } catch (error) {
    console.warn('Failed to parse word timings JSON', error);
    return null;
  }
}
