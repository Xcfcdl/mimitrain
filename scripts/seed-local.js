// 临时脚本用于在本地环境插入示例数据
// 由于TypeScript配置问题，使用JavaScript版本

const { drizzle } = require('drizzle-orm/d1');
const Database = require('better-sqlite3');

// 示例数据
const seedData = {
  users: [
    {
      id: 'user-1',
      email: 'admin@example.com',
      passwordHash: '$2a$10$example.hash.for.admin.user',
      role: 'super_admin',
      isActive: 1,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'user-2',
      email: 'member@example.com',
      passwordHash: '$2a$10$example.hash.for.member.user',
      role: 'member',
      isActive: 1,
      createdAt: '2024-01-02T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z'
    }
  ],

  activationCodes: [
    {
      code: 'DEMO2024001',
      isUsed: 1,
      usedByUserId: 'user-2',
      usedAt: '2024-01-02T00:00:00Z',
      createdAt: '2024-01-01T00:00:00Z'
    },
    {
      code: 'DEMO2024002',
      isUsed: 0,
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
  ]
};

async function insertSeedData() {
  try {
    console.log('开始插入示例数据到本地SQLite数据库...');
    
    // 连接到本地SQLite数据库文件
    const targetPath = process.env.DEV_DB_PATH || './dev.sqlite';
const sqlite = new Database(targetPath);
    
    // 插入用户数据
    const insertUser = sqlite.prepare(`
      INSERT OR REPLACE INTO users (id, email, passwordHash, role, isActive, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    for (const user of seedData.users) {
      insertUser.run(user.id, user.email, user.passwordHash, user.role, user.isActive, user.createdAt, user.updatedAt);
    }
    console.log('✓ 用户数据插入完成');
    
    // 插入激活码数据
    const insertActivationCode = sqlite.prepare(`
      INSERT OR REPLACE INTO activationCodes (code, isUsed, usedByUserId, usedAt, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    for (const code of seedData.activationCodes) {
      insertActivationCode.run(code.code, code.isUsed, code.usedByUserId, code.usedAt, code.createdAt);
    }
    console.log('✓ 激活码数据插入完成');
    
    // 插入分类数据
    const insertCategory = sqlite.prepare(`
      INSERT OR REPLACE INTO categories (id, type, name, description, metadata, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const category of seedData.categories) {
      insertCategory.run(category.id, category.type, category.name, category.description, category.metadata, category.createdAt);
    }
    console.log('✓ 分类数据插入完成');
    
    // 插入标签数据
    const insertTag = sqlite.prepare(`
      INSERT OR REPLACE INTO tags (id, name, description, color, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    for (const tag of seedData.tags) {
      insertTag.run(tag.id, tag.name, tag.description, tag.color, tag.createdAt);
    }
    console.log('✓ 标签数据插入完成');
    
    // 插入音频材料数据
    const insertAudioMaterial = sqlite.prepare(`
      INSERT OR REPLACE INTO audioMaterials (id, userId, categoryId, title, description, r2ObjectKey, subtitleR2Key, difficulty, durationSeconds, status, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    for (const material of seedData.audioMaterials) {
      insertAudioMaterial.run(
        material.id, material.userId, material.categoryId, material.title, 
        material.description, material.r2ObjectKey, material.subtitleR2Key, 
        material.difficulty, material.durationSeconds, material.status, 
        material.createdAt, material.updatedAt
      );
    }
    console.log('✓ 音频材料数据插入完成');
    
    sqlite.close();
    console.log('所有示例数据插入完成！');
    
  } catch (error) {
    console.error('插入示例数据时出错:', error);
    throw error;
  }
}

// 执行插入
insertSeedData().catch(console.error);