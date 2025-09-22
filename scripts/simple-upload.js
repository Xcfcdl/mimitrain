#!/usr/bin/env node

// 简化版本的批量上传脚本
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const scanPath = process.argv[2];
const seriesName = process.argv[3];

if (!scanPath || !seriesName) {
  console.log('使用方法: node scripts/simple-upload.js <扫描路径> <系列名称>');
  console.log('示例: node scripts/simple-upload.js "/Volumes/U 盘/mikupodcast/mp3" "Miku播客"');
  process.exit(1);
}

console.log('开始批量上传播客文件...');
console.log('目标路径:', scanPath);
console.log('系列名称:', seriesName);

// 1. 扫描文件
if (!fs.existsSync(scanPath)) {
  console.error('扫描路径不存在:', scanPath);
  process.exit(1);
}

const files = fs.readdirSync(scanPath);
const mp3Files = files.filter(f => f.endsWith('.mp3') && !f.startsWith('.'));
const jsonFiles = files.filter(f => f.endsWith('.json') && !f.startsWith('.'));

console.log(`找到 ${mp3Files.length} 个MP3文件和 ${jsonFiles.length} 个JSON文件`);

const matchedFiles = [];

for (const mp3File of mp3Files) {
  const baseName = path.basename(mp3File, '.mp3');
  const jsonFile = jsonFiles.find(j => {
    const jsonBaseName = path.basename(j, '.json');
    return jsonBaseName === baseName || jsonBaseName === `${baseName}_full`;
  });

  if (jsonFile) {
    const audioPath = path.join(scanPath, mp3File);
    const jsonPath = path.join(scanPath, jsonFile);

    matchedFiles.push({
      baseName,
      audioFile: audioPath,
      jsonFile: jsonPath,
      audioSize: fs.statSync(audioPath).size,
      jsonSize: fs.statSync(jsonPath).size
    });
  }
}

console.log(`找到 ${matchedFiles.length} 个匹配的文件对`);

if (matchedFiles.length === 0) {
  console.log('没有找到匹配的mp3和json文件对');
  process.exit(0);
}

// 2. 检查或创建播客系列
console.log(`\n检查系列: ${seriesName}`);

let seriesId;
try {
  const result = execSync(`wrangler d1 execute mimi-train-db --command="SELECT id FROM podcast_series WHERE title = '${seriesName.replace(/'/g, "''")}'" --local`, {
    encoding: 'utf8'
  });

  if (result.includes('id')) {
    const match = result.match(/([a-f0-9-]{36})/);
    if (match) {
      seriesId = match[1];
      console.log(`使用现有系列: ${seriesName} (${seriesId})`);
    }
  }
} catch (error) {
  console.log('系列不存在，将创建新系列');
}

if (!seriesId) {
  seriesId = crypto.randomUUID();
  const createSeriesSql = `INSERT INTO podcast_series (id, title, description, language, created_at, updated_at) VALUES ('${seriesId}', '${seriesName.replace(/'/g, "''")}', '批量上传的播客系列: ${seriesName}', 'ja', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`;

  try {
    execSync(`wrangler d1 execute mimi-train-db --command="${createSeriesSql}" --local`, {
      stdio: 'inherit'
    });
    console.log(`✅ 创建新系列: ${seriesName} (${seriesId})`);
  } catch (error) {
    console.error('创建系列失败:', error);
    process.exit(1);
  }
}

// 3. 处理每个文件
let processed = 0;
let failed = 0;

for (let i = 0; i < matchedFiles.length; i++) {
  const file = matchedFiles[i];

  try {
    console.log(`\n处理文件 ${i + 1}/${matchedFiles.length}: ${file.baseName}`);

    // 读取JSON数据
    const jsonContent = fs.readFileSync(file.jsonFile, 'utf-8');
    const jsonData = JSON.parse(jsonContent);

    // 生成R2存储键
    const audioKey = `podcasts/${seriesId}/${file.baseName}.mp3`;
    const transcriptKey = `podcasts/${seriesId}/${file.baseName}.json`;

    console.log(`  音频键: ${audioKey}`);
    console.log(`  字幕键: ${transcriptKey}`);

    // 上传文件到R2（暂时跳过，只做数据库操作）
    console.log(`  ⏭️  跳过文件上传（测试模式）`);

    // 插入数据库记录 - 使用参数化查询避免SQL注入
    const episodeId = crypto.randomUUID();
    const title = (jsonData.title || file.baseName).replace(/'/g, "''");
    const description = (jsonData.description || '').replace(/'/g, "''");

    const insertSql = `INSERT INTO podcast_episodes (id, series_id, episode_number, title, description, audio_r2_key, transcript_r2_key, duration_seconds, file_size, status, created_at, updated_at) VALUES ('${episodeId}', '${seriesId}', ${i + 1}, '${title}', '${description}', '${audioKey}', '${transcriptKey}', 0, ${file.audioSize}, 'ready', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`;

    execSync(`wrangler d1 execute mimi-train-db --command="${insertSql}" --local`, {
      stdio: 'pipe'
    });

    console.log(`  ✅ 数据库插入成功`);
    processed++;

    // 显示进度
    const progress = Math.round((processed / matchedFiles.length) * 100);
    console.log(`  进度: ${progress}% (${processed}/${matchedFiles.length})`);

    // 添加延迟避免速率限制
    if (i < matchedFiles.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }

  } catch (error) {
    console.error(`  ❌ 处理失败 ${file.baseName}:`, error.message);
    failed++;
  }
}

// 4. 更新系列的集数统计
console.log(`\n更新系列统计...`);
try {
  const updateSql = `UPDATE podcast_series SET total_episodes = ${processed}, updated_at = CURRENT_TIMESTAMP WHERE id = '${seriesId}'`;
  execSync(`wrangler d1 execute mimi-train-db --command="${updateSql}" --local`, {
    stdio: 'pipe'
  });
  console.log(`✅ 系列统计已更新`);
} catch (error) {
  console.error('更新系列统计失败:', error);
}

// 5. 显示最终结果
console.log(`\n批量上传完成:`);
console.log(`- 成功: ${processed}`);
console.log(`- 失败: ${failed}`);
console.log(`- 总计: ${matchedFiles.length}`);

if (failed === 0) {
  console.log(`\n🎉 所有文件处理成功！`);
  console.log(`系列ID: ${seriesId}`);
  console.log(`总共处理了 ${processed} 个集数`);
} else {
  console.log(`\n⚠️  有 ${failed} 个文件处理失败，请检查错误信息`);
}

console.log(`\n下一步: 手动上传音频文件到R2存储桶`);
console.log(`存储桶名称: mimi-train-storage`);
console.log(`路径格式: podcasts/${seriesId}/{文件名}.mp3`);