export interface SeriesSummary {
  id: string;
  title: string;
  description: string | null;
  createdAt: string | null;
  totalMaterials: number;
  totalDurationSeconds: number;
  isCurrent: boolean;
}

export interface SeriesDetail extends SeriesSummary {}

export interface SeriesMaterialSummary {
  id: string;
  title: string;
  description: string | null;
  durationSeconds: number | null;
  episodeNumber: number | null;
  hasTranscript: boolean;
  difficulty: string | null;
  updatedAt: string | null;
}
