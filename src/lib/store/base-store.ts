import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEMO_USER_ID } from '@/lib/api/constants';

/**
 * 基础状态管理工具，减少重复代码
 */

/**
 * 通用状态操作类型
 */
export interface BaseStoreState<T = any> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
}

/**
 * 通用状态操作
 */
export interface BaseStoreActions<T = any> {
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  resetError: () => void;
  setData: (data: T) => void;
  clearData: () => void;
}

/**
 * API 操作相关类型
 */
export interface ApiOperationOptions {
  headers?: Record<string, string>;
  showErrorToast?: boolean;
  retryCount?: number;
  retryDelay?: number;
}

/**
 * 通用响应处理器
 */
export async function handleApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorMessage = '';
    try {
      const text = await response.text();
      try {
        const errorData = JSON.parse(text);
        errorMessage = errorData.error?.message || errorData.message || text;
      } catch {
        errorMessage = text;
      }
    } catch {
      errorMessage = response.statusText;
    }
    throw new Error(errorMessage || `HTTP ${response.status}`);
  }

  const data = await response.json();

  // 处理新的标准化响应格式
  if (data && typeof data === 'object' && 'success' in data) {
    if (data.success) {
      return (data as any).data;
    } else {
      const errorData = (data as any).error || {};
      throw new Error(errorData.message || (data as any).message || '请求失败');
    }
  }

  return data;
}

/**
 * 通用 API 请求函数
 */
export async function fetchWithRetry<T>(
  url: string,
  options: RequestInit & ApiOperationOptions = {}
): Promise<T> {
  const {
    headers = {},
    showErrorToast = true,
    retryCount = 2,
    retryDelay = 1000,
    ...fetchOptions
  } = options;

  const defaultHeaders = {
    'x-user-id': DEMO_USER_ID,
    'Content-Type': 'application/json',
    ...headers,
  };

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retryCount; attempt++) {
    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers: defaultHeaders,
      });

      return await handleApiResponse<T>(response);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < retryCount) {
        console.warn(`请求失败，${retryDelay}ms 后重试 (尝试 ${attempt + 1}/${retryCount}):`, error);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
    }
  }

  if (showErrorToast && lastError) {
    console.error('请求失败:', lastError);
  }

  throw lastError || new Error('请求失败');
}

/**
 * 创建基础 store 的工具函数
 */
export function createBaseStore<T>(
  initialState: BaseStoreState<T>,
  actions?: Partial<BaseStoreActions<T>>
) {
  return (set: (partial: Partial<BaseStoreState<T>>) => void, get: () => BaseStoreState<T>) => ({
    ...initialState,

    setLoading: (loading: boolean) => {
      set({ isLoading: loading, error: null });
    },

    setError: (error: string | null) => {
      set({ error, isLoading: false });
    },

    resetError: () => {
      set({ error: null });
    },

    setData: (data: T) => {
      set({
        data,
        isLoading: false,
        error: null,
        lastUpdated: new Date().toISOString()
      });
    },

    clearData: () => {
      set({
        data: null,
        isLoading: false,
        error: null,
        lastUpdated: null
      });
    },

    ...actions,
  });
}

/**
 * 创建持久化 store 的工具函数
 */
export function createPersistentStore<T extends Record<string, any>>(
  name: string,
  initialState: T,
  options?: {
    partialize?: (state: T) => Partial<T>;
    version?: number;
  }
) {
  return create<T>()(
    persist(
      (set, get) => initialState,
      {
        name,
        partialize: options?.partialize,
        version: options?.version || 1,
        storage: typeof window !== 'undefined'
          ? {
              getItem: (name: string) => {
                const item = localStorage.getItem(name);
                return item ? JSON.parse(item) : null;
              },
              setItem: (name: string, value) => localStorage.setItem(name, JSON.stringify(value)),
              removeItem: (name: string) => localStorage.removeItem(name),
            }
          : undefined,
      }
    )
  );
}

/**
 * 通用的缓存键生成器
 */
export function createCacheKey(prefix: string, ...parts: (string | number | undefined)[]): string {
  const validParts = parts.filter(part => part !== undefined && part !== null);
  return `${prefix}:${validParts.join(':')}`;
}

/**
 * 通用的缓存失效策略
 */
export interface CacheStrategy {
  ttl: number; // 缓存时间（毫秒）
  maxSize?: number; // 最大缓存条目数
  keyGenerator: (...args: any[]) => string;
}

/**
 * 简单的内存缓存实现
 */
export class SimpleCache<T = any> {
  private cache = new Map<string, { data: T; expires: number }>();
  private maxSize: number;

  constructor(maxSize: number = 100) {
    this.maxSize = maxSize;
  }

  set(key: string, data: T, ttl: number = 5 * 60 * 1000): void {
    if (this.cache.size >= this.maxSize) {
      // 删除最旧的条目
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }

    this.cache.set(key, {
      data,
      expires: Date.now() + ttl,
    });
  }

  get(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expires) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }
}