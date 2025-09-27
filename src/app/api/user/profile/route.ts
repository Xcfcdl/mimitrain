import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getDb } from '@/lib/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import type { UserProfile } from '@/types/user';

export async function GET(request: NextRequest) {
  try {
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const db = getDb();
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    const userProfile: UserProfile = {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: Boolean(user.isActive),
      createdAt: user.createdAt || '',
      updatedAt: user.updatedAt || '',
    };

    return NextResponse.json(userProfile);
  } catch (error) {
    console.error('获取用户资料失败:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取用户资料失败' },
      { status: 500 }
    );
  }
}