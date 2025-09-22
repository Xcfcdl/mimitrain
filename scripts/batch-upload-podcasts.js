#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 批量上传到Cloudflare Workers的脚本
class PodcastBatchUploader {
  constructor(scanPath, db, r2Bucket) {
    this.scanPath = scanPath;
    this.db = db;
    this.r2Bucket = r2Bucket;
  }

  async scanFiles() {
    if (!fs.existsSync(this.scanPath)) {
      throw new Error(`扫描路径不存在: ${this.scanPath}`);
    }

    const files = fs.readdirSync(this.scanPath);
    const mp3Files = files.filter(f => f.endsWith('.mp3') && !f.startsWith('.'));
    const jsonFiles = files.filter(f => f.endsWith('.json') && !f.startsWith('.'));

    const matchedFiles = [];

    for (const mp3File of mp3Files) {
      const baseName = path.basename(mp3File, '.mp3');
      const jsonFile = jsonFiles.find(j => {
        const jsonBaseName = path.basename(j, '.json');
        return jsonBaseName === baseName || jsonBaseName === `${baseName}_full`;
      });

      if (jsonFile) {
        const audioPath = path.join(this.scanPath, mp3File);
        const jsonPath = path.join(this.scanPath, jsonFile);

        matchedFiles.push({
          baseName,
          audioFile: audioPath,
          jsonFile: jsonPath,
          audioSize: fs.statSync(audioPath).size,
          jsonSize: fs.statSync(jsonPath).size
        });
      }
    }

    return matchedFiles;
  }

  async uploadToR2(filePath, key) {
    const fileContent = fs.readFileSync(filePath);
    await this.r2Bucket.put(key, fileContent);
  }

  async processFile(file, seriesId) {
    console.log(`处理文件: ${file.baseName}`);

    // 读取JSON数据
    const jsonContent = fs.readFileSync(file.jsonFile, 'utf-8');
    const jsonData = JSON.parse(jsonContent);

    // 生成R2存储键
    const audioKey = `podcasts/${seriesId}/${file.baseName}.mp3`;
    const transcriptKey = `podcasts/${seriesId}/${file.baseName}.json`;

    // 上传到R2
    await this.uploadToR2(file.audioFile, audioKey);
    await this.uploadToR2(file.jsonFile, transcriptKey);

    // 插入剧集记录
    const episodeData = {
      id: crypto.randomUUID(),
      seriesId: seriesId,
      title: jsonData.title || file.baseName,
      description: jsonData.description || '',
      audioUrl: audioKey,
      transcriptUrl: transcriptKey,
      duration: 0, // 需要从音频文件获取
      episodeNumber: 0, // 需要计算
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      await this.db.prepare(`
        INSERT INTO podcast_episodes (
          id, seriesId, title, description, audioUrl, transcriptUrl,
          duration, episodeNumber, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        episodeData.id,
        episodeData.seriesId,
        episodeData.title,
        episodeData.description,
        episodeData.audioUrl,
        episodeData.transcriptUrl,
        episodeData.duration,
        episodeData.episodeNumber,
        episodeData.createdAt,
        episodeData.updatedAt
      ).run();

      console.log(`✅ 完成: ${file.baseName}`);
    } catch (error) {
      console.error(`❌ 数据库插入失败 ${file.baseName}:`, error);
      throw error;
    }
  }

  async processBatch(seriesName) {
    try {
      console.log(`开始扫描路径: ${this.scanPath}`);

      // 扫描文件
      const files = await this.scanFiles();
      console.log(`找到 ${files.length} 个匹配的文件对`);

      if (files.length === 0) {
        console.log('没有找到匹配的mp3和json文件对');
        return;
      }

      // 创建或获取播客系列
      let series = await this.db.prepare('SELECT * FROM podcast_series WHERE title = ?').bind(seriesName).first();

      if (!series) {
        const seriesId = crypto.randomUUID();
        await this.db.prepare(`
          INSERT INTO podcast_series (
            id, title, description, coverImageUrl, createdAt, updatedAt
          ) VALUES (?, ?, ?, ?, ?, ?)
        `).bind(
          seriesId,
          seriesName,
          `批量上传的播客系列: ${seriesName}`,
          '',
          new Date().toISOString(),
          new Date().toISOString()
        ).run();

        series = { id: seriesId };
        console.log(`创建新系列: ${seriesName}`);
      } else {
        console.log(`使用现有系列: ${seriesName}`);
      }

      // 创建任务记录
      const taskId = crypto.randomUUID();
      await this.db.prepare(`
        INSERT INTO task_queue (
          id, type, status, data, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).bind(
        taskId,
        'batch_upload',
        'processing',
        JSON.stringify({ seriesId: series.id, fileCount: files.length }),
        new Date().toISOString(),
        new Date().toISOString()
      ).run();

      // 处理每个文件
      let processed = 0;
      let failed = 0;

      for (const file of files) {
        try {
          await this.processFile(file, series.id);
          processed++;
        } catch (error) {
          console.error(`❌ 处理失败 ${file.baseName}:`, error);
          failed++;
        }
      }

      // 更新任务状态
      await this.db.prepare(`
        UPDATE task_queue
        SET status = ?, data = ?, updatedAt = ?
        WHERE id = ?
      `).bind(
        failed === 0 ? 'completed' : 'failed',
        JSON.stringify({
          seriesId: series.id,
          fileCount: files.length,
          processed,
          failed
        }),
        new Date().toISOString(),
        taskId
      ).run();

      console.log(`\n批量上传完成:`);
      console.log(`- 成功: ${processed}`);
      console.log(`- 失败: ${failed}`);
      console.log(`- 总计: ${files.length}`);

    } catch (error) {
      console.error('批量上传失败:', error);
      throw error;
    }
  }
}

// 命令行使用
async function main() {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.log('使用方法: node scripts/batch-upload-podcasts.js <扫描路径> <系列名称>');
    console.log('示例: node scripts/batch-upload-podcasts.js "/path/to/podcast/files" "我的播客系列"');
    console.log('\n注意: 此脚本需要在Cloudflare Workers环境中运行');
    console.log('请使用: wrangler dev --local-persistence --local-persist-to=./.wrangler/state');
    process.exit(1);
  }

  const [scanPath, seriesName] = args;

  try {
    // 使用Cloudflare Workers环境
    const uploader = new PodcastBatchUploader(scanPath, env.DB, env.BUCKET);
    await uploader.processBatch(seriesName);

  } catch (error) {
    console.error('执行失败:', error);
    process.exit(1);
  }
}

// 导出给Workers使用
export { PodcastBatchUploader };

// 如果直接运行此脚本
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}