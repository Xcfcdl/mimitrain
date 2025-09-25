import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { proxyToWorker, handleApiError, createSuccessResponse } from '@/lib/api/worker-proxy';

/**
 * API 路由装饰器类型
 */
type ApiHandler = (request: NextRequest, context?: any) => Promise<NextResponse>;

/**
 * 认证装饰器 - 确保用户已登录
 */
export function withAuth(handler: ApiHandler): ApiHandler {
  return async (request: NextRequest, context?: any) => {
    try {
      const userId = getRequestUserId(request);
      if (!userId) {
        return NextResponse.json({ error: '未授权访问' }, { status: 401 });
      }

      // 将 userId 添加到请求头中供后续使用
      request.headers.set('x-user-id', userId);

      return await handler(request, context);
    } catch (error) {
      return handleApiError(error, 'authentication');
    }
  };
}

/**
 * Worker 代理装饰器 - 自动代理到 Worker 或回退到本地
 */
export function withWorkerProxy(
  workerPath: string | ((params: any) => string),
  options: {
    method?: string;
    fallback?: (request: NextRequest, context?: any) => Promise<any>;
  } = {}
): (handler: ApiHandler) => ApiHandler {
  return (handler: ApiHandler) => {
    return async (request: NextRequest, context?: any) => {
      try {
        const path = typeof workerPath === 'function' ? workerPath(context) : workerPath;

        return await proxyToWorker(
          request,
          path,
          {
            method: options.method || request.method,
            headers: Object.fromEntries(request.headers.entries()),
            fallback: options.fallback ? () => options.fallback!(request, context) : undefined
          }
        );
      } catch (error) {
        return handleApiError(error, 'worker proxy');
      }
    };
  };
}

/**
 * 数据验证装饰器 - 使用 Zod 验证请求体或查询参数
 */
export function withValidation<T>(
  schema: {
    body?: any;
    query?: any;
    params?: any;
  },
  handler: (data: T, request: NextRequest, context?: any) => Promise<NextResponse>
): ApiHandler {
  return async (request: NextRequest, context?: any) => {
    try {
      const data: any = {};

      // 验证请求体
      if (schema.body && request.method !== 'GET') {
        const body = await request.json();
        const validatedBody = schema.body.safeParse(body);
        if (!validatedBody.success) {
          return NextResponse.json(
            { error: '请求体验证失败', details: validatedBody.error.errors },
            { status: 400 }
          );
        }
        Object.assign(data, validatedBody.data);
      }

      // 验证查询参数
      if (schema.query) {
        const url = new URL(request.url);
        const query = Object.fromEntries(url.searchParams);
        const validatedQuery = schema.query.safeParse(query);
        if (!validatedQuery.success) {
          return NextResponse.json(
            { error: '查询参数验证失败', details: validatedQuery.error.errors },
            { status: 400 }
          );
        }
        Object.assign(data, validatedQuery.data);
      }

      // 验证路径参数
      if (schema.params && context?.params) {
        const params = await context.params;
        const validatedParams = schema.params.safeParse(params);
        if (!validatedParams.success) {
          return NextResponse.json(
            { error: '路径参数验证失败', details: validatedParams.error.errors },
            { status: 400 }
          );
        }
        Object.assign(data, validatedParams.data);
      }

      return await handler(data, request, context);
    } catch (error) {
      return handleApiError(error, 'validation');
    }
  };
}

/**
 * 错误边界装饰器 - 捕获所有未处理的错误
 */
export function withErrorBoundary(handler: ApiHandler): ApiHandler {
  return async (request: NextRequest, context?: any) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return handleApiError(error, 'api boundary');
    }
  };
}

/**
 * 缓存装饰器 - 简单的内存缓存
 */
const cache = new Map<string, { data: any; expires: number }>();

export function withCache(
  keyGenerator: (request: NextRequest, context?: any) => string,
  ttl: number = 5 * 60 * 1000 // 5分钟默认
): (handler: ApiHandler) => ApiHandler {
  return (handler: ApiHandler) => {
    return async (request: NextRequest, context?: any) => {
      try {
        const cacheKey = keyGenerator(request, context);
        const cached = cache.get(cacheKey);

        if (cached && Date.now() < cached.expires) {
          return createSuccessResponse(cached.data);
        }

        const response = await handler(request, context);

        // 只缓存成功的响应
        if (response.status === 200) {
          const data = await response.clone().json();
          cache.set(cacheKey, {
            data,
            expires: Date.now() + ttl
          });
        }

        return response;
      } catch (error) {
        return handleApiError(error, 'cache');
      }
    };
  };
}

/**
 * 组合装饰器 - 便捷的组合常用装饰器
 */
export function createApiHandler(
  handler: ApiHandler,
  options: {
    requireAuth?: boolean;
    workerPath?: string | ((params: any) => string);
    validation?: {
      body?: any;
      query?: any;
      params?: any;
    };
    cache?: {
      keyGenerator: (request: NextRequest, context?: any) => string;
      ttl?: number;
    };
  } = {}
): ApiHandler {
  let decoratedHandler = handler;

  // 添加认证
  if (options.requireAuth) {
    decoratedHandler = withAuth(decoratedHandler);
  }

  // 添加缓存
  if (options.cache) {
    decoratedHandler = withCache(
      options.cache.keyGenerator,
      options.cache.ttl
    )(decoratedHandler);
  }

  // 添加验证
  if (options.validation) {
    const validationHandler = async (data: any, request: NextRequest, context?: any) => {
      return await decoratedHandler(request, context);
    };
    decoratedHandler = withValidation(options.validation, validationHandler);
  }

  // 添加 Worker 代理
  if (options.workerPath) {
    decoratedHandler = withWorkerProxy(options.workerPath)(decoratedHandler);
  }

  // 添加错误边界
  decoratedHandler = withErrorBoundary(decoratedHandler);

  return decoratedHandler;
}