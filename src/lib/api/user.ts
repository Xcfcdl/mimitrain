import type { NextRequest } from 'next/server';
import { DEMO_USER_ID } from '@/lib/api/constants';

export function getRequestUserId(request: NextRequest): string {
  // TODO: 集成真正的 JWT 解析逻辑；目前暂存 header 方案便于开发
  return request.headers.get('x-user-id') ?? DEMO_USER_ID;
}
