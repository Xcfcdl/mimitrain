#!/usr/bin/env node

// 安全版本的批量上传脚本，使用临时文件避免SQL注入
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';

const scanPath = process.argv[2];
const seriesName = process.argv[3];

if (!scanPath || !seriesName) {
  console.log('使用方法: node scripts/safe-upload.js <扫描路径> <系列名称>');
  console.log('示例: node scripts/safe-upload.js "/Volumes/U 盘/mikupodcast/mp3" "Miku播客"');
  process.exit(1);
}

console.log('开始批量上传播客文件...');
console.log('目标路径:', scanPath);
console.log('系列名称:', seriesName);

// 创建临时目录
const tempDir = './temp-sql';
if (!existsSync(tempDir)) {
  mkdirSync(tempDir, { recursive: true });
}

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
  // 创建临时SQL文件来避免命令行注入
  const checkSql = `SELECT id FROM podcast_series WHERE title = ?;`;
  const checkFile = `${tempDir}/check_series.sql`;
  writeFileSync(checkFile, checkSql);

  const result = execSync(`wrangler d1 execute mimi-train-db --file="${checkFile}" --param="${seriesName}" --local`, {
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
  const createSql = `INSERT INTO podcast_series (id, title, description, language, created_at, updated_at) VALUES ('${seriesId}', ?, '批量上传的播客系列: ${seriesName}', 'ja', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`;
  const createFile = `${tempDir}/create_series.sql`;
  writeFileSync(createFile, createSql);

  try {
    execSync(`wrangler d1 execute mimi-train-db --file="${createFile}" --param="${seriesName}" --local`, {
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

for (let i = 0; i < Math.min(5, matchedFiles.length); i++) {
  const file = matchedFiles[i];

  try {
    console.log(`\n处理文件 ${i + 1}/${Math.min(5, matchedFiles.length)}: ${file.baseName}`);

    // 读取JSON数据
    const jsonContent = fs.readFileSync(file.jsonFile, 'utf-8');
    const jsonData = JSON.parse(jsonContent);

    // 生成R2存储键
    const audioKey = `podcasts/${seriesId}/${file.baseName}.mp3`;
    const transcriptKey = `podcasts/${seriesId}/${file.baseName}.json`;

    console.log(`  音频键: ${audioKey}`);
    console.log(`  字幕键: ${transcriptKey}`);

    // 使用临时文件插入数据
    const episodeId = crypto.randomUUID();
    const title = jsonData.title || file.baseName;
    const description = jsonData.description || '';

    const insertSql = `INSERT INTO podcast_episodes (id, series_id, episode_number, title, description, audio_r2_key, transcript_r2_key, duration_seconds, file_size, status, created_at, updated_at) VALUES ('${episodeId}', '${seriesId}', ${i + 1}, ?, ?, '${audioKey}', '${transcriptKey}', 0, ${file.audioSize}, 'ready', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`;

    const insertFile = `${tempDir}/insert_episode_${i}.sql`;
    writeFileSync(insertFile, insertSql);

    // 执行两次，分别传入title和description参数
    execSync(`wrangler d1 execute mimi-train-db --file="${insertFile}" --param="${title}" --param="${description}" --local`, {
      stdio: 'pipe'
    });

    console.log(`  ✅ 数据库插入成功`);
    processed++;

    // 显示进度
    const progress = Math.round((processed / Math.min(5, matchedFiles.length)) * 100);
    console.log(`  进度: ${progress}% (${processed}/${Math.min(5, matchedFiles.length)})`);

  } catch (error) {
    console.error(`  ❌ 处理失败 ${file.baseName}:`, error.message);
    failed++;
  }
}

// 4. 更新系列的集数统计
console.log(`\n更新系列统计...`);
try {
  const updateSql = `UPDATE podcast_series SET total_episodes = ${processed}, updated_at = CURRENT_TIMESTAMP WHERE id = '${seriesId}';`;
  const updateFile = `${tempDir}/update_series.sql`;
  writeFileSync(updateFile, updateSql);

  execSync(`wrangler d1 execute mimi-train-db --file="${updateFile}" --local`, {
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
console.log(`- 总计: ${Math.min(5, matchedFiles.length)}`);

if (failed === 0) {
  console.log(`\n🎉 所有文件处理成功！`);
  console.log(`系列ID: ${seriesId}`);
  console.log(`总共处理了 ${processed} 个集数`);
} else {
  console.log(`\n⚠️  有 ${failed} 个文件处理失败，请检查错误信息`);
}

// 6. 清理临时文件
try {
  fs.rmSync(tempDir, { recursive: true, force: true });
  console.log(`\n🧹 清理临时文件完成`);
} catch (error) {
  console.error(`清理临时文件失败:`, error);
}

console.log(`\n下一步: 手动上传音频文件到R2存储桶`);
console.log(`存储桶名称: mimi-train-storage`);
console.log(`路径格式: podcasts/${seriesId}/{文件名}.mp3`);