#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// 使用wrangler命令行工具进行批量上传的脚本
class WranglerBatchUploader {
  constructor(scanPath) {
    this.scanPath = scanPath;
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

  async uploadFile(filePath, key) {
    console.log(`上传文件: ${filePath} -> ${key}`);

    try {
      // 使用wrangler r2 object put命令上传文件
      execSync(`wrangler r2 object put mimi-train-storage/${key} --file="${filePath}"`, {
        stdio: 'inherit'
      });
      console.log(`✅ 上传成功: ${key}`);
    } catch (error) {
      console.error(`❌ 上传失败: ${key}`, error);
      throw error;
    }
  }

  async insertEpisode(seriesId, episodeData) {
    const { title, description, audioUrl, transcriptUrl } = episodeData;

    try {
      // 使用wrangler d1 execute命令插入数据
      const sql = `
        INSERT INTO podcast_episodes (
          id, seriesId, episodeNumber, title, description, audioR2Key, transcriptR2Key,
          durationSeconds, status, createdAt, updatedAt
        ) VALUES (
          '${crypto.randomUUID()}',
          '${seriesId}',
          0,
          '${title.replace(/'/g, "''")}',
          '${description.replace(/'/g, "''")}',
          '${audioUrl}',
          '${transcriptUrl}',
          0,
          'ready',
          '${new Date().toISOString()}',
          '${new Date().toISOString()}'
        )
      `;

      execSync(`wrangler d1 execute mimi-train-db --command="${sql}"`, {
        stdio: 'inherit'
      });

      console.log(`✅ 数据库插入成功: ${title}`);
    } catch (error) {
      console.error(`❌ 数据库插入失败: ${title}`, error);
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

      // 检查或创建播客系列
      console.log(`\n处理系列: ${seriesName}`);

      let seriesId;
      try {
        // 检查系列是否存在
        const result = execSync(`wrangler d1 execute mimi-train-db --command="SELECT id FROM podcast_series WHERE title = '${seriesName.replace(/'/g, "''")}'"`, {
          encoding: 'utf8'
        });

        if (result.includes('id')) {
          // 提取seriesId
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
        const createSeriesSql = `
          INSERT INTO podcast_series (
            id, title, description, language, coverImageR2Key, createdAt, updatedAt
          ) VALUES (
            '${seriesId}',
            '${seriesName.replace(/'/g, "''")}',
            '批量上传的播客系列: ${seriesName}',
            'ja',
            '',
            '${new Date().toISOString()}',
            '${new Date().toISOString()}'
          )
        `;

        execSync(`wrangler d1 execute mimi-train-db --command="${createSeriesSql}"`, {
          stdio: 'inherit'
        });

        console.log(`✅ 创建新系列: ${seriesName} (${seriesId})`);
      }

      // 处理每个文件
      let processed = 0;
      let failed = 0;

      for (const file of files) {
        try {
          console.log(`\n处理文件: ${file.baseName}`);

          // 读取JSON数据
          const jsonContent = fs.readFileSync(file.jsonFile, 'utf-8');
          const jsonData = JSON.parse(jsonContent);

          // 生成R2存储键
          const audioKey = `podcasts/${seriesId}/${file.baseName}.mp3`;
          const transcriptKey = `podcasts/${seriesId}/${file.baseName}.json`;

          // 上传文件
          await this.uploadFile(file.audioFile, audioKey);
          await this.uploadFile(file.jsonFile, transcriptKey);

          // 插入数据库记录
          await this.insertEpisode(seriesId, {
            title: jsonData.title || file.baseName,
            description: jsonData.description || '',
            audioUrl: audioKey,
            transcriptUrl: transcriptKey
          });

          processed++;
          console.log(`✅ 完成: ${file.baseName} (${processed}/${files.length})`);

          // 添加延迟避免速率限制
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (error) {
          console.error(`❌ 处理失败 ${file.baseName}:`, error);
          failed++;
        }
      }

      console.log(`\n批量上传完成:`);
      console.log(`- 成功: ${processed}`);
      console.log(`- 失败: ${failed}`);
      console.log(`- 总计: ${files.length}`);

      if (failed === 0) {
        console.log(`\n🎉 所有文件上传成功！`);
        console.log(`系列ID: ${seriesId}`);
        console.log(`访问 https://mimi-train.your-domain.com/admin/podcasts 查看上传结果`);
      } else {
        console.log(`\n⚠️  有 ${failed} 个文件上传失败，请检查错误信息`);
      }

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
    console.log('使用方法: node scripts/upload-via-wrangler.js <扫描路径> <系列名称>');
    console.log('示例: node scripts/upload-via-wrangler.js "/Volumes/U 盘/mikupodcast/mp3" "Miku播客"');
    console.log('\n要求:');
    console.log('1. 确保已安装 wrangler CLI');
    console.log('2. 确保已登录 Cloudflare 账户');
    console.log('3. 确保项目配置正确');
    process.exit(1);
  }

  const [scanPath, seriesName] = args;

  try {
    console.log('开始批量上传播客文件...');
    console.log('目标路径:', scanPath);
    console.log('系列名称:', seriesName);
    console.log('');

    const uploader = new WranglerBatchUploader(scanPath);
    await uploader.processBatch(seriesName);

  } catch (error) {
    console.error('执行失败:', error);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { WranglerBatchUploader };