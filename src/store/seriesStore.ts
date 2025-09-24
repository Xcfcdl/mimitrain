import { create } from "zustand";
import type { SeriesDetail, SeriesMaterialSummary, SeriesSummary } from "@/types/series";
import { DEMO_USER_ID } from "@/lib/api/constants";

interface SeriesState {
  series: SeriesSummary[];
  currentSeries: SeriesDetail | null;
  materialsMap: Record<string, SeriesMaterialSummary[]>;
  isLoading: boolean;
  error: string | null;
  fetchSeries: () => Promise<void>;
  fetchCurrentSeries: () => Promise<void>;
  fetchSeriesDetail: (_seriesId: string) => Promise<SeriesDetail | null>;
  fetchSeriesMaterials: (_seriesId: string) => Promise<SeriesMaterialSummary[]>;
  setCurrentSeries: (_seriesId: string) => Promise<void>;
  resetError: () => void;
}

const defaultHeaders = {
  "x-user-id": DEMO_USER_ID,
  "Content-Type": "application/json",
};

type SetState = (_partial: Partial<SeriesState>) => void;

type GetState = () => SeriesState;

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || response.statusText);
  }
  return response.json() as Promise<T>;
}

export const useSeriesStore = create<SeriesState>((set: SetState, get: GetState) => ({
  series: [],
  currentSeries: null,
  materialsMap: {},
  isLoading: false,
  error: null,

  async fetchSeries() {
    try {
      set({ isLoading: true, error: null });
      const res = await fetch("/api/series", { headers: { "x-user-id": DEMO_USER_ID } });
      const series = await handleResponse<SeriesSummary[]>(res);
      set({ series });
    } catch (error) {
      console.error(error);
      set({ error: error instanceof Error ? error.message : "加载系列失败" });
    } finally {
      set({ isLoading: false });
    }
  },

  async fetchCurrentSeries() {
    try {
      const res = await fetch("/api/user/current-series", { headers: { "x-user-id": DEMO_USER_ID } });
      const currentSeries = await handleResponse<SeriesDetail | null>(res);
      set({ currentSeries });
      if (currentSeries) {
        set({
          series: get().series.map((item) => ({
            ...item,
            isCurrent: item.id === currentSeries.id,
          })),
        });
      }
    } catch (error) {
      console.error(error);
      set({ error: error instanceof Error ? error.message : "获取当前系列失败" });
    }
  },

  async fetchSeriesDetail(seriesId: string) {
    try {
      const res = await fetch(`/api/series/${seriesId}`, { headers: { "x-user-id": DEMO_USER_ID } });
      const detail = await handleResponse<SeriesDetail>(res);
      if (detail.isCurrent) {
        set({ currentSeries: detail });
      }
      return detail;
    } catch (error) {
      console.error(error);
      set({ error: error instanceof Error ? error.message : "获取系列详情失败" });
      return null;
    }
  },

  async fetchSeriesMaterials(seriesId: string) {
    try {
      if (get().materialsMap[seriesId]) {
        return get().materialsMap[seriesId];
      }
      const res = await fetch(`/api/series/${seriesId}/materials`, { headers: { "x-user-id": DEMO_USER_ID } });
      const materials = await handleResponse<SeriesMaterialSummary[]>(res);
      set({ materialsMap: { ...get().materialsMap, [seriesId]: materials } });
      return materials;
    } catch (error) {
      console.error(error);
      set({ error: error instanceof Error ? error.message : "获取系列材料失败" });
      return [];
    }
  },

  async setCurrentSeries(seriesId: string) {
    try {
      const res = await fetch("/api/user/current-series", {
        method: "PATCH",
        headers: defaultHeaders,
        body: JSON.stringify({ seriesId }),
      });
      const response = await handleResponse<{ currentSeries: SeriesDetail }>(res);

      set({
        currentSeries: response.currentSeries,
        series: get().series.map((item) => ({
          ...item,
          isCurrent: item.id === seriesId,
        })),
      });
    } catch (error) {
      console.error(error);
      set({ error: error instanceof Error ? error.message : "设为当前系列失败" });
      throw error;
    }
  },

  resetError() {
    set({ error: null });
  },
}));
