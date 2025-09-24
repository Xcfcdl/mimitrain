export interface MaterialDetail {
  id: string;
  title: string;
  description: string | null;
  durationSeconds: number | null;
  difficulty: string | null;
  status: string | null;
  r2ObjectKey: string;
  subtitleR2Key: string | null;
  seriesId: string | null;
  seriesTitle: string | null;
  updatedAt: string | null;
}

export interface TranscriptSegmentDTO {
  id: number;
  startTime: number;
  endTime: number;
  textOriginal: string;
  textTranslation: string | null;
  wordTimings: unknown[] | null;
}

export interface MaterialProgressDTO {
  userId: string;
  materialId: string;
  lastPlayedPositionSeconds: number;
  completedLoops: number;
  notes: string | null;
  lastTrainedAt: string;
}
