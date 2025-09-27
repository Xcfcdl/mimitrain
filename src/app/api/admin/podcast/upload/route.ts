import type { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getWorkerBase() {
  const base = (process.env.NEXT_PUBLIC_WORKER_URL || process.env.WORKER_URL || '').trim().replace(/\/+$/, '');
  return base || null;
}

export async function POST(req: NextRequest) {
  try {
    const workerBase = getWorkerBase();
    if (!workerBase) {
      return new Response(JSON.stringify({ error: 'Worker URL is not configured' }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      });
    }

    const auth = req.headers.get('authorization') || req.headers.get('Authorization') || '';
    if (!auth) {
      // 可按需放宽，但建议管理端必须带鉴权
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });
    }

    // 读取前端/脚本提交的 multipart
    const form = await req.formData();

    // 重建 FormData 以确保在 Node 端转发正常
    const out = new FormData();
    for (const [key, value] of form.entries()) {
      if (value instanceof File) {
        out.append(key, value, value.name);
      } else {
        out.append(key, String(value));
      }
    }

    const uploadUrl = `${workerBase}/upload`;
    const resp = await fetch(uploadUrl, {
      method: 'POST',
      headers: { Authorization: auth },
      body: out,
    } as RequestInit);

    if (!resp.ok) {
      const text = await resp.text();
      return new Response(JSON.stringify({ error: 'Worker upload failed', status: resp.status, detail: text }), {
        status: 502,
        headers: { 'content-type': 'application/json' },
      });
    }

    // 期望 Worker 返回 JSON：{ audioR2Key, subtitleR2Key }
    const json = await resp.json() as Record<string, any>;

    // 成功上传后触发页面缓存失效，默认刷新 /series；也可通过环境变量配置多个路径（逗号分隔）
    const pathsToRevalidate = (process.env.NEXT_PUBLIC_REVALIDATE_PATHS || process.env.REVALIDATE_PATHS || '/series')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    for (const p of pathsToRevalidate) {
      try {
        revalidatePath(p);
      } catch (_) {
        // 忽略单个刷新失败，避免影响整体返回
      }
    }

    return new Response(JSON.stringify({ ...json, refreshedPaths: pathsToRevalidate }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Unknown error' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}