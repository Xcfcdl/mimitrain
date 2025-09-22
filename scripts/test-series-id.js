#!/usr/bin/env node

// 测试系列ID提取的脚本
import { execSync } from 'child_process';

const seriesName = 'Miku播客';

console.log('测试系列ID提取...');
console.log('系列名称:', seriesName);

const checkSql = `SELECT id FROM podcast_series WHERE title = '${seriesName}';`;
console.log('SQL查询:', checkSql);

try {
  const result = execSync(`wrangler d1 execute mimi-train-db --command="${checkSql}" --local`, {
    encoding: 'utf8'
  });

  console.log('原始结果:');
  console.log(result);

  // 测试不同的ID提取方法
  console.log('\n测试ID提取方法:');

  // 方法1: 查找JSON中的id字段
  const idMatch = result.match(/"id":\s*"([a-f0-9-]{36})"/);
  if (idMatch && idMatch[1]) {
    console.log('方法1 (JSON id字段):', idMatch[1]);
  }

  // 方法2: 查找任何UUID格式
  const uuidMatch = result.match(/([a-f0-9-]{36})/);
  if (uuidMatch && uuidMatch[1]) {
    console.log('方法2 (UUID格式):', uuidMatch[1]);
  }

  // 检查是否包含数据库ID
  if (result.includes('658db239-8957-445a-8ec5-335bea06ab46')) {
    console.log('警告: 结果包含数据库ID，这可能引起混淆');
  }

} catch (error) {
  console.log('查询失败:', error.message);
}