import { create } from "zustand";
import type { SeriesDetail, SeriesMaterialSummary, SeriesSummary } from "@/types/series";
import { fetchWithRetry, createCacheKey, SimpleCache } from "@/lib/store/base-store";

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
  invalidateSeriesMaterials: (_seriesId: string) => void;
  refreshSeriesMaterials: (_seriesId: string) => Promise<SeriesMaterialSummary[]>;
  resetError: () => void;
  invalidateAllMaterials: () => void;
}

// 材料缓存实例
const materialsCache = new SimpleCache<SeriesMaterialSummary[]>(50);

export const useSeriesStore = create<SeriesState>((set: SetState, get: GetState) => ({
  series: [],
  currentSeries: null,
  materialsMap: {},
  isLoading: false,
  error: null,

  async fetchSeries() {
    try {
      set({ isLoading: true, error: null });
      const series = await fetchWithRetry<SeriesSummary[]>("/api/series");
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
      const currentSeries = await fetchWithRetry<SeriesDetail | null>("/api/user/current-series");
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
      const detail = await fetchWithRetry<SeriesDetail>(`/api/series/${seriesId}`);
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
    const cacheKey = createCacheKey("materials", seriesId);

    // 检查内存缓存
    const cached = materialsCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    // 检查 store 缓存
    if (get().materialsMap[seriesId]) {
      return get().materialsMap[seriesId];
    }

    try {
      const materials = await fetchWithRetry<SeriesMaterialSummary[]>(`/api/series/${seriesId}/materials`);

      // 更新缓存
      materialsCache.set(cacheKey, materials, 5 * 60 * 1000); // 5分钟缓存
      set({ materialsMap: { ...get().materialsMap, [seriesId]: materials } });

      return materials;
    } catch (error) {
      console.error(error);
      set({ error: error instanceof Error ? error.message : "获取系列材料失败" });
      return [];
    }
  },

  invalidateSeriesMaterials(seriesId: string) {
    const map = { ...get().materialsMap };
    delete map[seriesId];
    set({ materialsMap: map });
  },

  async refreshSeriesMaterials(seriesId: string) {
    try {
      // 先失效，再强制拉取最新材料列表
      const map = { ...get().materialsMap };
      delete map[seriesId];
      set({ materialsMap: map });

      const res = await fetch(`/api/series/${seriesId}/materials`, { headers: { "x-user-id": DEMO_USER_ID } });
      const materials = await handleResponse<SeriesMaterialSummary[]>(res);
      set({ materialsMap: { ...get().materialsMap, [seriesId]: materials } });
      return materials;
    } catch (error) {
      console.error(error);
      set({ error: error instanceof Error ? error.message : "刷新系列材料失败" });
      return [];
    }
  },

  async setCurrentSeries(seriesId: string) {
    try {
      const response = await fetchWithRetry<{ currentSeries: SeriesDetail }>("/api/user/current-series", {
        method: "PATCH",
        body: JSON.stringify({ seriesId }),
      });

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

  invalidateSeriesMaterials(seriesId: string) {
    const map = { ...get().materialsMap };
    delete map[seriesId];
    set({ materialsMap: map });

    // 同时清理内存缓存
    const cacheKey = createCacheKey("materials", seriesId);
    materialsCache.delete(cacheKey);
  },

  refreshSeriesMaterials(seriesId: string) {
    const map = { ...get().materialsMap };
    delete map[seriesId];
    set({ materialsMap: map });

    // 同时清理内存缓存
    const cacheKey = createCacheKey("materials", seriesId);
    materialsCache.delete(cacheKey);

    // 强制重新获取
    return get().fetchSeriesMaterials(seriesId);
  },

  invalidateAllMaterials() {
    // 清空所有系列的材料缓存，确保后续访问会重新拉取
    set({ materialsMap: {} });
    materialsCache.clear();
  },
}));
