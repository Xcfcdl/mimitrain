/**
 * JLPT文件上传到R2存储的脚本
 * 上传音频和字幕文件到Cloudflare R2存储
 *
 * Usage:
 *  npx tsx scripts/upload-jlpt-files-to-r2.ts --dry-run
 *  npx tsx scripts/upload-jlpt-files-to-r2.ts --commit
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_DIR = path.join(__dirname, '..', 'datas', '打包数据version0.1');
const DB_PATH = path.join(__dirname, '..', 'dev.sqlite');
const R2_BUCKET_NAME = 'mimi-train-storage';

type CliArgs = {
  dryRun?: boolean;
  commit?: boolean;
  limit?: number;
};

function parseArgs(): CliArgs {
  const args: CliArgs = {};
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === '--dry-run') args.dryRun = true;
    if (arg === '--commit') args.commit = true;
    if (arg.startsWith('--limit=')) args.limit = parseInt(arg.split('=')[1]);
  }
  if (!args.dryRun && !args.commit) args.dryRun = true;
  return args;
}

function uploadToR2(filePath: string, r2Key: string, dryRun = true, maxRetries = 3): boolean {
  try {
    if (!fs.existsSync(filePath)) {
      console.error(`   ❌ 文件不存在: ${filePath}`);
      return false;
    }

    const command = `wrangler r2 object put ${R2_BUCKET_NAME}/${r2Key} --file="${filePath}"`;

    if (dryRun) {
      console.log(`   📤 [DRY RUN] 上传: ${filePath} -> r2://${R2_BUCKET_NAME}/${r2Key}`);
      return true;
    }

    // 重试逻辑
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`   📤 上传中 (尝试 ${attempt}/${maxRetries}): ${filePath} -> r2://${R2_BUCKET_NAME}/${r2Key}`);
        execSync(command, { stdio: 'inherit', timeout: 300000 }); // 5分钟超时
        console.log(`   ✅ 上传成功: ${r2Key}`);
        return true;
      } catch (uploadError) {
        const errorMessage = uploadError.message || '';
        if (attempt < maxRetries && (
          errorMessage.includes('fetch failed') ||
          errorMessage.includes('Connect Timeout Error') ||
          errorMessage.includes('UND_ERR_CONNECT_TIMEOUT') ||
          errorMessage.includes('ETIMEDOUT')
        )) {
          console.log(`   ⏳ 网络超时，${attempt === maxRetries - 1 ? '最后' : `${attempt + 1}`}次重试...`);
          // 等待时间递增：2秒、4秒、6秒
          const waitTime = attempt * 2000;
          const startTime = Date.now();
          while (Date.now() - startTime < waitTime) {
            // 忙等待（简单实现）
          }
          continue;
        } else {
          console.error(`   ❌ 上传失败: ${uploadError}`);
          return false;
        }
      }
    }

    return false;
  } catch (error) {
    console.error(`   ❌ 上传失败: ${error}`);
    return false;
  }
}

async function main() {
  const args = parseArgs();

  console.log('📁 基础目录:', BASE_DIR);
  console.log('🗄️  数据库:', DB_PATH);
  console.log('🪣 R2存储桶:', R2_BUCKET_NAME);
  console.log('📋 模式:', args.dryRun ? '预演模式' : '实际执行');

  if (!fs.existsSync(BASE_DIR)) {
    console.error('❌ 基础目录不存在:', BASE_DIR);
    process.exit(1);
  }

  // 连接数据库
  const db = new Database(DB_PATH);

  // 获取所有JLPT材料
  const materials = db.prepare(`
    SELECT id, r2ObjectKey, subtitleR2Key, category_id
    FROM audio_materials
    WHERE category_id LIKE 'jlpt-%'
    ORDER BY category_id, id
  `).all();

  console.log(`📊 找到 ${materials.length} 个JLPT材料需要上传文件`);

  if (args.limit) {
    materials.length = Math.min(materials.length, args.limit);
    console.log(`📏 限制处理 ${materials.length} 个材料`);
  }

  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (const material of materials) {
    const level = material.category_id.replace('jlpt-', '');
    console.log(`\n🎯 处理材料: ${material.id} (${level.toUpperCase()})`);

    // 检查并上传音频文件
    if (material.r2ObjectKey) {
      const r2PathParts = material.r2ObjectKey.split('/');
      const level = r2PathParts[1]; // n1, n2, n3, etc.
      const year = r2PathParts[2]; // 2011, 2012, etc.
      const month = r2PathParts[3]; // 07, 12, etc.
      const filename = r2PathParts[4]; // group_x_xx_xx-xxxx.mp3
      const audioPath = path.join(BASE_DIR, level.toUpperCase(), year, month, 'audio', filename);

      // 检查R2中是否已存在
      try {
        if (!args.dryRun) {
          // 简化逻辑：直接尝试上传，让R2处理重复文件
          if (uploadToR2(audioPath, material.r2ObjectKey, false)) {
            successCount++;
          } else {
            errorCount++;
          }
        } else {
          // 预演模式：只检查本地文件
          if (fs.existsSync(audioPath)) {
            uploadToR2(audioPath, material.r2ObjectKey, true);
            successCount++;
          } else {
            console.log(`   ⚠️  音频文件不存在: ${audioPath}`);
            errorCount++;
          }
        }
      } catch (error) {
        console.log(`   ⚠️  处理音频文件时出错: ${error}`);
        // 直接尝试上传
        if (uploadToR2(audioPath, material.r2ObjectKey, false)) {
          successCount++;
        } else {
          errorCount++;
        }
      }
    } else {
      console.log(`   ⚠️  材料没有音频文件路径`);
      errorCount++;
    }

    // 检查并上传字幕文件
    if (material.subtitleR2Key) {
      const r2PathParts = material.subtitleR2Key.split('/');
      const level = r2PathParts[1]; // n1, n2, n3, etc.
      const year = r2PathParts[2]; // 2011, 2012, etc.
      const month = r2PathParts[3]; // 07, 12, etc.
      const filename = r2PathParts[4]; // group_x_xx_xx-xxxx_full.json
      const subtitlePath = path.join(BASE_DIR, level.toUpperCase(), year, month, 'subtitles', filename);

      try {
        if (!args.dryRun) {
          // 简化逻辑：直接尝试上传，让R2处理重复文件
          if (uploadToR2(subtitlePath, material.subtitleR2Key, false)) {
            successCount++;
          } else {
            errorCount++;
          }
        } else {
          // 预演模式：只检查本地文件
          if (fs.existsSync(subtitlePath)) {
            uploadToR2(subtitlePath, material.subtitleR2Key, true);
            successCount++;
          } else {
            console.log(`   ⚠️  字幕文件不存在: ${subtitlePath}`);
            errorCount++;
          }
        }
      } catch (error) {
        console.log(`   ⚠️  处理字幕文件时出错: ${error}`);
        // 直接尝试上传
        if (uploadToR2(subtitlePath, material.subtitleR2Key, false)) {
          successCount++;
        } else {
          errorCount++;
        }
      }
    } else {
      console.log(`   ⚠️  材料没有字幕文件路径`);
      errorCount++;
    }
  }

  console.log(`\n📊 上传总结:`);
  console.log(`   📁 总材料数: ${materials.length}`);
  console.log(`   ✅ 成功/跳过: ${successCount}`);
  console.log(`   ❌ 错误: ${errorCount}`);
  console.log(`   ⏭️  跳过: ${skipCount}`);

  if (args.dryRun) {
    console.log(`\n💡 使用 --commit 参数执行实际上传`);
  } else {
    console.log(`\n🎉 文件上传完成！`);
    console.log(`\n📝 下一步:`);
    console.log(`   1. 验证R2存储中的文件`);
    console.log(`   2. 测试应用中的音频播放功能`);
    console.log(`   3. 检查字幕加载是否正常`);
  }

  db.close();
}

main().catch((error) => {
  console.error('❌ 错误:', error);
  process.exit(1);
});