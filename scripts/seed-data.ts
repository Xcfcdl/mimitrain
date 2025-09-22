import { drizzle } from 'drizzle-orm/d1';
import { 
  users, 
  activationCodes, 
  categories, 
  tags, 
  materialTags, 
  audioMaterials, 
  transcriptSegments,
  trainingProgress,
  userSessions,
  trainingSessions 
} from '../src/db/schema';

export const seedData = {
  users: [
    {
      id: 'user-1',
      email: 'admin@example.com',
      passwordHash: '$2a$10$example.hash.for.admin.user',
      role: 'super_admin',
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'user-2',
      email: 'member@example.com',
      passwordHash: '$2a$10$example.hash.for.member.user',
      role: 'member',
      isActive: true,
      createdAt: '2024-01-02T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z'
    }
  ],

  activationCodes: [
    {
      code: 'DEMO2024001',
      isUsed: true,
      usedByUserId: 'user-2',
      usedAt: '2024-01-02T00:00:00Z',
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      code: 'DEMO2024002',
      isUsed: false,
      usedByUserId: null,
      usedAt: null,
      createdAt: '2024-01-01T00:00:00Z'
    }
  ],

  categories: [
    {
      id: 'cat-jlpt-n5',
      type: 'jlpt',
      name: 'JLPT N5 真题',
      description: '日语能力考试N5级别听力真题',
      metadata: JSON.stringify({ level: 'N5', year: 2023 }),
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'cat-podcast-news',
      type: 'podcast',
      name: 'NHK新闻播客',
      description: 'NHK日语新闻播客节目',
      metadata: JSON.stringify({ source: 'NHK', category: 'news' }),
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'cat-anime-movie',
      type: 'movie',
      name: '动画电影',
      description: '日本动画电影片段',
      metadata: JSON.stringify({ genre: 'animation', rating: 'G' }),
      createdAt: '2024-01-01T00:00:00Z'
    }
  ],

  tags: [
    {
      id: 'tag-beginner',
      name: '初级',
      description: '适合初学者的内容',
      color: '#4CAF50',
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'tag-daily-conversation',
      name: '日常会话',
      description: '日常生活对话内容',
      color: '#2196F3',
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'tag-business',
      name: '商务日语',
      description: '商务场景日语',
      color: '#FF9800',
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'tag-exam-prep',
      name: '考试准备',
      description: 'JLPT考试准备材料',
      color: '#9C27B0',
      createdAt: '2024-01-01T00:00:00Z'
    }
  ],

  audioMaterials: [
    {
      id: 'material-1',
      userId: 'user-1',
      categoryId: 'cat-jlpt-n5',
      title: 'JLPT N5 听力练习 - 自我介绍',
      description: '基础的自我介绍对话练习',
      r2ObjectKey: 'audio/jlpt-n5-self-introduction.mp3',
      subtitleR2Key: 'subtitles/jlpt-n5-self-introduction.json',
      difficulty: 'beginner',
      durationSeconds: 120,
      status: 'ready',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'material-2',
      userId: 'user-1',
      categoryId: 'cat-podcast-news',
      title: 'NHK新闻 - 今日天气预报',
      description: '简单的天气预报新闻',
      r2ObjectKey: 'audio/nhk-weather-forecast.mp3',
      subtitleR2Key: 'subtitles/nhk-weather-forecast.json',
      difficulty: 'intermediate',
      durationSeconds: 180,
      status: 'ready',
      createdAt: '2024-01-02T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z'
    },
    {
      id: 'material-3',
      userId: 'user-1',
      categoryId: 'cat-anime-movie',
      title: '千与千寻 - 经典对话片段',
      description: '宫崎骏动画中的经典对话',
      r2ObjectKey: 'audio/spirited-away-dialogue.mp3',
      subtitleR2Key: 'subtitles/spirited-away-dialogue.json',
      difficulty: 'advanced',
      durationSeconds: 240,
      status: 'ready',
      createdAt: '2024-01-03T00:00:00Z',
      updatedAt: '2024-01-03T00:00:00Z'
    }
  ],

  materialTags: [
    { id: 'mt-1', materialId: 'material-1', tagId: 'tag-beginner', createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mt-2', materialId: 'material-1', tagId: 'tag-daily-conversation', createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mt-3', materialId: 'material-1', tagId: 'tag-exam-prep', createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mt-4', materialId: 'material-2', tagId: 'tag-daily-conversation', createdAt: '2024-01-02T00:00:00Z' },
    { id: 'mt-5', materialId: 'material-3', tagId: 'tag-daily-conversation', createdAt: '2024-01-03T00:00:00Z' }
  ],

  transcriptSegments: [
    {
      materialId: 'material-1',
      startTime: 0,
      endTime: 3000,
      textOriginal: 'はじめまして。',
      textTranslation: '初次见面。',
      wordTimings: JSON.stringify([
        { word: 'はじめまして', start: 0, end: 2800 }
      ]),
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      materialId: 'material-1',
      startTime: 3000,
      endTime: 6000,
      textOriginal: '私の名前は田中です。',
      textTranslation: '我的名字是田中。',
      wordTimings: JSON.stringify([
        { word: '私の', start: 3000, end: 3500 },
        { word: '名前は', start: 3500, end: 4200 },
        { word: '田中', start: 4200, end: 5000 },
        { word: 'です', start: 5000, end: 5800 }
      ]),
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      materialId: 'material-2',
      startTime: 0,
      endTime: 4000,
      textOriginal: '今日の天気は晴れです。',
      textTranslation: '今天的天气是晴天。',
      wordTimings: JSON.stringify([
        { word: '今日の', start: 0, end: 800 },
        { word: '天気は', start: 800, end: 1800 },
        { word: '晴れ', start: 1800, end: 2800 },
        { word: 'です', start: 2800, end: 3800 }
      ]),
      createdAt: '2024-01-02T00:00:00Z'
    }
  ],

  trainingProgress: [
    {
      userId: 'user-2',
      materialId: 'material-1',
      lastPlayedPositionSeconds: 45,
      completedLoops: 3,
      notes: '自我介绍部分需要多练习',
      lastTrainedAt: '2024-01-05T10:30:00Z'
    },
    {
      userId: 'user-2',
      materialId: 'material-2',
      lastPlayedPositionSeconds: 120,
      completedLoops: 1,
      notes: '天气词汇比较简单',
      lastTrainedAt: '2024-01-06T14:20:00Z'
    }
  ],

  userSessions: [
    {
      id: 'session-1',
      userId: 'user-2',
      token: 'demo-session-token-123',
      expiresAt: '2024-12-31T23:59:59Z',
      isActive: true,
      userAgent: 'Mozilla/5.0 Demo Browser',
      ipAddress: '127.0.0.1',
      createdAt: '2024-01-05T09:00:00Z',
      lastAccessedAt: '2024-01-06T15:00:00Z'
    }
  ],

  trainingSessions: [
    {
      id: 'training-1',
      userId: 'user-2',
      materialId: 'material-1',
      trainingMode: 'listening',
      durationSeconds: 300,
      completionRate: 85,
      playbackSpeed: 100,
      loopsCompleted: 2,
      notes: '听力理解良好',
      startedAt: '2024-01-05T10:00:00Z',
      completedAt: '2024-01-05T10:05:00Z'
    },
    {
      id: 'training-2',
      userId: 'user-2',
      materialId: 'material-1',
      trainingMode: 'shadowing',
      durationSeconds: 420,
      completionRate: 70,
      playbackSpeed: 80,
      loopsCompleted: 3,
      notes: '跟读练习，语速稍慢',
      startedAt: '2024-01-05T10:30:00Z',
      completedAt: '2024-01-05T10:37:00Z'
    },
    {
      id: 'training-3',
      userId: 'user-2',
      materialId: 'material-2',
      trainingMode: 'listening',
      durationSeconds: 180,
      completionRate: 95,
      playbackSpeed: 100,
      loopsCompleted: 1,
      notes: '新闻类内容理解很好',
      startedAt: '2024-01-06T14:00:00Z',
      completedAt: '2024-01-06T14:03:00Z'
    }
  ]
};

export async function insertSeedData(db: any) {
  console.log('开始插入示例数据...');
  
  // 插入用户
  await db.insert(users).values(seedData.users);
  console.log('✓ 用户数据插入完成');
  
  // 插入激活码
  await db.insert(activationCodes).values(seedData.activationCodes);
  console.log('✓ 激活码数据插入完成');
  
  // 插入分类
  await db.insert(categories).values(seedData.categories);
  console.log('✓ 分类数据插入完成');
  
  // 插入标签
  await db.insert(tags).values(seedData.tags);
  console.log('✓ 标签数据插入完成');
  
  // 插入音频材料
  await db.insert(audioMaterials).values(seedData.audioMaterials);
  console.log('✓ 音频材料数据插入完成');
  
  // 插入材料标签关联
  await db.insert(materialTags).values(seedData.materialTags);
  console.log('✓ 材料标签关联数据插入完成');
  
  // 插入转录片段
  await db.insert(transcriptSegments).values(seedData.transcriptSegments);
  console.log('✓ 转录片段数据插入完成');
  
  // 插入训练进度
  await db.insert(trainingProgress).values(seedData.trainingProgress);
  console.log('✓ 训练进度数据插入完成');
  
  // 插入用户会话
  await db.insert(userSessions).values(seedData.userSessions);
  console.log('✓ 用户会话数据插入完成');
  
  // 插入训练会话
  await db.insert(trainingSessions).values(seedData.trainingSessions);
  console.log('✓ 训练会话数据插入完成');
  
  console.log('所有示例数据插入完成！');
}