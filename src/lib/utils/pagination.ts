// 分页工具类型定义
export interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    itemsPerPage: number;
  };
}

export interface CursorPaginatedResponse<T> {
  data: T[];
  pagination: {
    nextCursor?: string;
    previousCursor?: string;
    hasMore: boolean;
    totalItems?: number;
  };
}

// 分页参数验证
export const paginationSchema = {
  page: (value: number) => Math.max(1, value),
  limit: (value: number) => Math.min(Math.max(1, value), 100), // 最大100条
  cursor: (value: string) => value
};

// 偏移分页工具函数
export function calculateOffsetPagination(
  page: number,
  limit: number,
  totalItems: number
): PaginatedResponse<never>['pagination'] {
  const totalPages = Math.ceil(totalItems / limit);

  return {
    currentPage: page,
    totalPages,
    totalItems,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    itemsPerPage: limit,
  };
}

// 游标分页工具函数
export function calculateCursorPagination<T extends { id: string; createdAt?: string }>(
  items: T[],
  limit: number,
  totalItems?: number
): CursorPaginatedResponse<T>['pagination'] {
  const hasMore = items.length === limit;
  const nextCursor = hasMore ? items[items.length - 1].id : undefined;

  return {
    nextCursor,
    previousCursor: undefined, // 简化实现，不提供反向游标
    hasMore,
    totalItems,
  };
}

// 从URL中提取分页参数
export function extractPaginationParams(request: Request): PaginationParams {
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const cursor = searchParams.get('cursor') || undefined;

  return {
    page: paginationSchema.page(page),
    limit: paginationSchema.limit(limit),
    cursor,
  };
}

// SQL分页查询构建器
export function buildPaginationQuery(
  baseQuery: any,
  pagination: PaginationParams,
  orderBy: string = 'created_at DESC'
) {
  if (pagination.cursor) {
    // 游标分页
    return baseQuery
      .where('id', '<', pagination.cursor)
      .orderBy(orderBy)
      .limit(pagination.limit || 20);
  } else {
    // 偏移分页
    const offset = ((pagination.page || 1) - 1) * (pagination.limit || 20);
    return baseQuery
      .orderBy(orderBy)
      .limit(pagination.limit || 20)
      .offset(offset);
  }
}

// 生成缓存键，包含分页信息
export function generateCacheKeyWithPagination(
  baseKey: string,
  pagination: PaginationParams
): string {
  if (pagination.cursor) {
    return `${baseKey}:cursor:${pagination.cursor}:${pagination.limit}`;
  }
  return `${baseKey}:page:${pagination.page}:${pagination.limit}`;
}