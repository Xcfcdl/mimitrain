import { NextRequest, NextResponse } from 'next/server';

/**
 * 统一的 Cloudflare Worker 代理工具
 * 避免在多个 API 路由中重复代理逻辑
 */
export async function proxyToWorker<T = any>(
  request: NextRequest,
  workerPath: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: any;
    fallback?: () => Promise<T>;
  } = {}
): Promise<NextResponse | T> {
  const { method = 'GET', headers = {}, body, fallback } = options;

  const workerUrl = getWorkerUrl();

  if (!workerUrl) {
    return fallback ? await fallback() : createServiceUnavailableResponse();
  }

  try {
    const base = workerUrl.replace(/\/+$/, '');
    const url = `${base}${workerPath}`;

    const fetchOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    if (body && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
      fetchOptions.body = JSON.stringify(body);
    }

    const res = await fetch(url, fetchOptions);

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.warn(`Worker ${workerPath} 响应非 2xx：`, res.status, text);
      return NextResponse.json({ error: '请求失败' }, { status: res.status || 502 });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.warn(`代理到 Worker 失败，回退到本地：`, error);

    if (fallback) {
      return await fallback();
    }

    return NextResponse.json({ error: '服务不可用' }, { status: 503 });
  }
}

/**
 * 获取 Worker URL，统一环境变量处理逻辑
 */
export function getWorkerUrl(): string | undefined {
  return process.env.WORKER_URL ||
    process.env.NEXT_PUBLIC_WORKER_URL ||
    process.env.CLOUDFLARE_WORKER_URL;
}

/**
 * 创建标准化的服务不可用响应
 */
export function createServiceUnavailableResponse(message: string = '服务不可用'): NextResponse {
  return NextResponse.json({ error: message }, { status: 503 });
}

/**
 * 统一的错误处理工具
 */
export function handleApiError(error: unknown, context: string): NextResponse {
  console.error(`Error in ${context}:`, error);

  if (error instanceof Error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ error: '未知错误' }, { status: 500 });
}

/**
 * 统一的成功响应工具
 */
export function createSuccessResponse<T>(data: T, status: number = 200): NextResponse {
  return NextResponse.json(data, { status });
}