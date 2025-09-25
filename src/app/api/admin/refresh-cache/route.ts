import type { NextRequest } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RefreshPayload = {
  paths?: string[];
  tags?: string[];
  scope?: 'page' | 'layout';
};

export async function POST(req: NextRequest) {
  try {
    // 简单的管理端权限保护（可按项目实际改造）
    const auth = req.headers.get('authorization') || req.headers.get('Authorization');
    if (!auth) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    const body = (await req.json()) as RefreshPayload;
    const scope = body.scope === 'layout' ? 'layout' : 'page';

    const revalidatedPaths: string[] = [];
    const revalidatedTags: string[] = [];

    if (Array.isArray(body.paths)) {
      for (const p of body.paths) {
        if (typeof p === 'string' && p.trim().length > 0) {
          revalidatePath(p, scope);
          revalidatedPaths.push(p);
        }
      }
    }

    if (Array.isArray(body.tags)) {
      for (const t of body.tags) {
        if (typeof t === 'string' && t.trim().length > 0) {
          revalidateTag(t);
          revalidatedTags.push(t);
        }
      }
    }

    if (revalidatedPaths.length === 0 && revalidatedTags.length === 0) {
      return new Response(JSON.stringify({ error: 'No valid paths or tags provided' }), { status: 400 });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        scope,
        revalidatedPaths,
        revalidatedTags,
        timestamp: Date.now(),
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Unknown error' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}