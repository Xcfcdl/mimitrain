#!/usr/bin/env node

// 初始化示例数据用于测试Dashboard API
const { execSync } = require('child_process');

console.log('开始初始化示例数据...');

// 创建示例用户
try {
  const userSql = `INSERT OR IGNORE INTO users (id, email, password_hash, role, is_active) VALUES ('demo-user-id', 'demo@example.com', '$2a$10$dummy', 'member', true);`;
  execSync(`wrangler d1 execute mimi-train-db --command="${userSql}" --local`, {
    stdio: 'pipe'
  });
  console.log('✅ 示例用户创建成功');
} catch (error) {
  console.log('用户可能已存在');
}

// 使用已知的Miku播客系列ID
const seriesId = 'ef430a2e-0c8d-4b6d-a8dd-3c15945b3469';
console.log(`使用播客系列ID: ${seriesId}`);

try {
  // 获取该系列的前5个集数
  const episodesResult = execSync(`wrangler d1 execute mimi-train-db --command="SELECT id, title, duration_seconds FROM podcast_episodes WHERE series_id = '${seriesId}' LIMIT 5;" --local`, {
    encoding: 'utf8'
  });

  // 提取集数ID和其他信息
  const episodeMatches = episodesResult.match(/"id":\s*"([a-f0-9-]{36})"/g) || [];
  const episodeIds = episodeMatches.map(match => match.match(/([a-f0-9-]{36})/)[1]);
  console.log(`找到 ${episodeIds.length} 个集数`);

  if (episodeIds.length > 0) {
    // 为每个集数创建训练进度
    episodeIds.forEach((episodeId, index) => {
      try {
        const progressSql = `INSERT OR IGNORE INTO training_progress (user_id, material_id, last_played_position_seconds, completed_loops, last_trained_at, is_completed) VALUES ('demo-user-id', '${episodeId}', ${index * 60}, ${index}, datetime('now', '-${index} days'), ${index === 0 ? 1 : 0});`;
        execSync(`wrangler d1 execute mimi-train-db --command="${progressSql}" --local`, {
          stdio: 'pipe'
        });
        console.log(`✅ 集数 ${index + 1} 训练进度创建成功`);
      } catch (error) {
        console.log(`集数 ${index + 1} 进度可能已存在`);
      }

      // 创建训练会话记录
      if (index < 3) { // 只为前3个集数创建会话记录
        try {
          const sessionSql = `INSERT OR IGNORE INTO training_sessions (id, user_id, material_id, training_mode, duration_seconds, completion_rate, playback_speed, loops_completed, started_at, completed_at) VALUES ('session-${episodeId}', 'demo-user-id', '${episodeId}', 'listening', ${300 + index * 60}, ${80 + index * 5}, 100, ${index + 1}, datetime('now', '-${index} days'), datetime('now', '-${index} days', '+5 minutes'));`;
          execSync(`wrangler d1 execute mimi-train-db --command="${sessionSql}" --local`, {
            stdio: 'pipe'
          });
          console.log(`✅ 集数 ${index + 1} 训练会话创建成功`);
        } catch (error) {
          console.log(`集数 ${index + 1} 会话可能已存在`);
        }
      }
    });

    console.log('🎉 示例数据初始化完成！');
    console.log('现在可以测试Dashboard页面了：http://localhost:3001/dashboard');
  } else {
    console.log('❌ 未找到播客集数数据');
  }
} catch (error) {
  console.error('初始化示例数据失败:', error.message);
}