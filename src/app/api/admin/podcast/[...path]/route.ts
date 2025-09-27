import type { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

function getWorkerUrl(): string | null {
  const fromPublic = process.env.NEXT_PUBLIC_WORKER_URL;
  const fromServer = process.env.WORKER_URL;
  const base = (fromPublic || fromServer || '').trim();
  if (!base) return null;
  // Remove trailing slashes
  return base.replace(/\/+$/, '');
}

function buildTargetUrl(workerBase: string, segments: string[]): string {
  const joined = segments.filter(Boolean).join('/');
  // Remove 'podcast' segment and route to actual worker endpoints
  const path = `/api/admin/${joined}`;
  return `${workerBase}${path.startsWith('/') ? path : `/${path}`}`;
}

function pickForwardHeaders(req: NextRequest): Headers {
  const incoming = req.headers;
  const forward = new Headers();

  // Allow-list critical headers
  const allow = [
    'authorization',
    'content-type',
    'accept',
    'accept-language',
    'x-request-id',
  ];

  for (const key of allow) {
    const val = incoming.get(key);
    if (val) forward.set(key, val);
  }

  // Ensure JSON by default if not set
  if (!forward.has('accept')) {
    forward.set('accept', 'application/json');
  }

  return forward;
}

async function proxy(request: NextRequest, params: Promise<{ path: string[] }>) {
  const workerUrl = getWorkerUrl();
  if (!workerUrl) {
    return new Response(
      JSON.stringify({
        error: 'WORKER_UNAVAILABLE',
        message: 'Worker URL is not configured (set NEXT_PUBLIC_WORKER_URL or WORKER_URL).',
      }),
      { status: 503, headers: { 'content-type': 'application/json' } },
    );
  }

  const { path } = await params;
  const targetUrl = buildTargetUrl(workerUrl, Array.isArray(path) ? path : []);

  const method = request.method;
  const headers = pickForwardHeaders(request);

  let body: BodyInit | undefined = undefined;
  // Only forward body for methods that can have one
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    // If content-type is json, forward raw text to preserve formatting
    const contentType = headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const text = await request.text();
      body = text;
    } else if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      body = form as unknown as BodyInit;
    } else {
      // Fallback to arrayBuffer for other types
      const buf = await request.arrayBuffer();
      body = buf as unknown as BodyInit;
    }
  }

  try {
    const res = await fetch(targetUrl, {
      method,
      headers,
      body,
      redirect: 'follow',
    });

    // Pass through status and body; normalize content-type
    const responseContentType =
      res.headers.get('content-type') || 'application/json; charset=utf-8';

    const payload = await res.arrayBuffer();
    return new Response(payload, {
      status: res.status,
      headers: { 'content-type': responseContentType },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: 'WORKER_FETCH_FAILED',
        message: err instanceof Error ? err.message : 'Unknown error',
        targetUrl,
      }),
      { status: 502, headers: { 'content-type': 'application/json' } },
    );
  }
}

// Handlers for all common HTTP methods
export async function GET(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}

export async function PUT(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}