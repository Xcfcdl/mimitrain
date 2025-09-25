/**
 * 缓存刷新工具
 * 用于在上传、编辑、删除操作后刷新相关缓存
 */

import { useSeriesStore } from '@/store/seriesStore';

export interface CacheRefreshOptions {
  /** 是否刷新系列列表 */
  refreshSeries?: boolean;
  /** 是否刷新材料列表 */
  refreshMaterials?: boolean;
  /** 是否刷新用户统计数据 */
  refreshUserStats?: boolean;
  /** 是否刷新所有缓存 */
  refreshAll?: boolean;
}

/**
 * 刷新应用缓存
 * @param options 缓存刷新选项
 */
export async function refreshAppCache(options: CacheRefreshOptions = {}) {
  const {
    refreshSeries = false,
    refreshMaterials = false,
    refreshUserStats = false,
    refreshAll = false
  } = options;

  try {
    const store = useSeriesStore.getState();

    if (refreshAll) {
      // 刷新所有缓存
      store.invalidateAllMaterials();
      await store.fetchSeries();
      await store.fetchCurrentSeries();
    } else {
      // 选择性刷新
      if (refreshSeries) {
        await store.fetchSeries();
        await store.fetchCurrentSeries();
      }

      if (refreshMaterials) {
        store.invalidateAllMaterials();
      }
    }

    console.log('缓存刷新完成:', { refreshSeries, refreshMaterials, refreshUserStats, refreshAll });
  } catch (error) {
    console.error('缓存刷新失败:', error);
    throw error;
  }
}

/**
 * 上传完成后刷新缓存
 * @param uploadType 上传类型
 * @param results 上传结果
 */
export async function refreshAfterUpload(uploadType: 'audio' | 'subtitle' | 'batch' | 'podcast', results?: any) {
  switch (uploadType) {
    case 'audio':
    case 'subtitle':
      // 单个文件上传，刷新所有相关缓存
      await refreshAppCache({ refreshAll: true });
      break;

    case 'batch':
    case 'podcast':
      // 批量上传，刷新所有缓存
      await refreshAppCache({ refreshAll: true });
      break;

    default:
      console.warn('未知的上传类型:', uploadType);
  }
}

/**
 * 编辑操作后刷新缓存
 * @param resourceType 资源类型
 * @param resourceId 资源ID
 */
export async function refreshAfterEdit(resourceType: 'series' | 'material' | 'category', resourceId?: string) {
  switch (resourceType) {
    case 'series':
      await refreshAppCache({ refreshSeries: true });
      break;

    case 'material':
      await refreshAppCache({ refreshMaterials: true });
      break;

    case 'category':
      await refreshAppCache({ refreshAll: true });
      break;

    default:
      console.warn('未知的资源类型:', resourceType);
  }
}

/**
 * 删除操作后刷新缓存
 * @param resourceType 资源类型
 * @param resourceId 资源ID
 */
export async function refreshAfterDelete(resourceType: 'series' | 'material' | 'category', resourceId?: string) {
  switch (resourceType) {
    case 'series':
    case 'category':
      await refreshAppCache({ refreshAll: true });
      break;

    case 'material':
      await refreshAppCache({ refreshMaterials: true });
      break;

    default:
      console.warn('未知的资源类型:', resourceType);
  }
}

/**
 * 获取缓存刷新回调函数
 * 用于组件的 onUploadComplete 等回调
 */
export function getCacheRefreshHandlers() {
  return {
    /** 上传完成后的缓存刷新 */
    onUploadComplete: async (files?: any[]) => {
      await refreshAfterUpload('audio', { files });
    },

    /** 批量上传完成后的缓存刷新 */
    onBatchUploadComplete: async (results?: any) => {
      await refreshAfterUpload('batch', results);
    },

    /** 播客上传完成后的缓存刷新 */
    onPodcastUploadComplete: async (results?: any) => {
      await refreshAfterUpload('podcast', results);
    },

    /** 编辑完成后的缓存刷新 */
    onEditComplete: async (resourceType: string, resourceId?: string) => {
      await refreshAfterEdit(resourceType as any, resourceId);
    },

    /** 删除完成后的缓存刷新 */
    onDeleteComplete: async (resourceType: string, resourceId?: string) => {
      await refreshAfterDelete(resourceType as any, resourceId);
    }
  };
}