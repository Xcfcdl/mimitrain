import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getDb } from '@/lib/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { AccountSettings } from '@/types/user';

// 设置验证模式
const settingsSchema = z.object({
  notifications: z.object({
    emailNotifications: z.boolean(),
    trainingReminders: z.boolean(),
    progressUpdates: z.boolean(),
  }),
  preferences: z.object({
    defaultDifficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    defaultPlaybackSpeed: z.number().min(50).max(200),
    autoPlayNext: z.boolean(),
    showSubtitles: z.boolean(),
  }),
  privacy: z.object({
    profileVisibility: z.enum(['public', 'private']),
    shareProgress: z.boolean(),
    allowDataCollection: z.boolean(),
  }),
});

// 默认设置
const defaultSettings: AccountSettings = {
  notifications: {
    emailNotifications: true,
    trainingReminders: true,
    progressUpdates: true,
  },
  preferences: {
    defaultDifficulty: 'intermediate',
    defaultPlaybackSpeed: 100,
    autoPlayNext: true,
    showSubtitles: true,
  },
  privacy: {
    profileVisibility: 'private',
    shareProgress: false,
    allowDataCollection: false,
  },
};

export async function GET(request: NextRequest) {
  try {
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const db = getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    // 从用户表的元数据字段获取设置，如果没有则使用默认设置
    let settings = defaultSettings;
    if (user.metadata) {
      try {
        const parsedMetadata = JSON.parse(user.metadata);
        if (parsedMetadata.settings) {
          settings = { ...defaultSettings, ...parsedMetadata.settings };
        }
      } catch (error) {
        console.warn('Failed to parse user metadata:', error);
      }
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error('获取用户设置失败:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取用户设置失败' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = settingsSchema.parse(body);

    const db = getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    // 解析现有元数据并更新设置
    let metadata = {};
    if (user.metadata) {
      try {
        metadata = JSON.parse(user.metadata);
      } catch (error) {
        console.warn('Failed to parse existing user metadata:', error);
      }
    }

    metadata.settings = validatedData;

    // 更新用户记录
    await db
      .update(users)
      .set({
        metadata: JSON.stringify(metadata),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(users.id, userId));

    return NextResponse.json({ success: true, settings: validatedData });
  } catch (error) {
    console.error('更新用户设置失败:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数验证失败', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : '更新用户设置失败' },
      { status: 500 }
    );
  }
}