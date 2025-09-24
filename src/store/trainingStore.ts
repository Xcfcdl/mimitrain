import { create } from "zustand";
import type { MaterialDetail, MaterialProgressDTO, TranscriptSegmentDTO } from "@/types/materials";
import { DEMO_USER_ID } from "@/lib/api/constants";

interface TrainingState {
  material: MaterialDetail | null;
  transcript: TranscriptSegmentDTO[];
  isLoading: boolean;
  error: string | null;
  currentTime: number;
  playbackRate: number;
  initialPosition: number;
  loadMaterial: (_materialId: string) => Promise<void>;
  setCurrentTime: (_time: number) => void;
  setPlaybackRate: (_rate: number) => void;
  saveProgress: (_materialId: string, _positionSeconds: number) => Promise<void>;
  reset: () => void;
}

async function fetchJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init);
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || response.statusText);
  }
  return response.json() as Promise<T>;
}

export const useTrainingStore = create<TrainingState>((set) => ({
  material: null,
  transcript: [],
  isLoading: false,
  error: null,
  currentTime: 0,
  playbackRate: 1,
  initialPosition: 0,

  async loadMaterial(materialId: string) {
    try {
      set({ isLoading: true, error: null, material: null, transcript: [] });
      const [material, transcript, progress] = await Promise.all([
        fetchJson<MaterialDetail>(`/api/materials/${materialId}`, {
          headers: { "x-user-id": DEMO_USER_ID },
        }),
        fetchJson<TranscriptSegmentDTO[]>(`/api/materials/${materialId}/transcript`, {
          headers: { "x-user-id": DEMO_USER_ID },
        }),
        (async () => {
          const response = await fetch(`/api/materials/${materialId}/progress`, {
            headers: { "x-user-id": DEMO_USER_ID },
          });
          if (response.status === 404) {
            return null;
          }
          if (!response.ok) {
            const message = await response.text();
            throw new Error(message || response.statusText);
          }
          return (await response.json()) as MaterialProgressDTO;
        })(),
      ]);

      const initialPosition = progress?.lastPlayedPositionSeconds ?? 0;

      set({
        material,
        transcript,
        isLoading: false,
        currentTime: initialPosition,
        initialPosition,
      });
    } catch (error) {
      console.error(error);
      set({
        error: error instanceof Error ? error.message : "加载训练材料失败",
        isLoading: false,
      });
    }
  },

  setCurrentTime(time: number) {
    set({ currentTime: time });
  },

  setPlaybackRate(rate: number) {
    set({ playbackRate: rate });
  },

  async saveProgress(materialId: string, positionSeconds: number) {
    try {
      await fetch(`/api/progress/${materialId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": DEMO_USER_ID,
        },
        body: JSON.stringify({ positionSeconds }),
      });
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  reset() {
    set({ material: null, transcript: [], currentTime: 0, playbackRate: 1, error: null, initialPosition: 0 });
  },
}));
