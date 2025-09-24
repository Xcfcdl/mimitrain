import { create } from "zustand";
import type { MaterialDetail, TranscriptSegmentDTO } from "@/types/materials";
import { DEMO_USER_ID } from "@/lib/api/constants";

interface TrainingState {
  material: MaterialDetail | null;
  transcript: TranscriptSegmentDTO[];
  isLoading: boolean;
  error: string | null;
  currentTime: number;
  playbackRate: number;
  loadMaterial: (materialId: string) => Promise<void>;
  setCurrentTime: (time: number) => void;
  setPlaybackRate: (rate: number) => void;
  saveProgress: (materialId: string, positionSeconds: number) => Promise<void>;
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

  async loadMaterial(materialId: string) {
    try {
      set({ isLoading: true, error: null, material: null, transcript: [] });
      const [material, transcript] = await Promise.all([
        fetchJson<MaterialDetail>(`/api/materials/${materialId}`, {
          headers: { "x-user-id": DEMO_USER_ID },
        }),
        fetchJson<TranscriptSegmentDTO[]>(`/api/materials/${materialId}/transcript`, {
          headers: { "x-user-id": DEMO_USER_ID },
        }),
      ]);

      set({ material, transcript, isLoading: false, currentTime: 0 });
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
    set({ material: null, transcript: [], currentTime: 0, playbackRate: 1, error: null });
  },
}));
