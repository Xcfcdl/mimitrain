import fs from 'fs';
import path from 'path';
import { drizzle } from 'drizzle-orm/d1';
import { podcastSeries, podcastEpisodes, taskQueue } from '../src/db/schema';
import { eq } from 'drizzle-orm';

interface PodcastFile {
  baseName: string;
  audioFile: string;
  jsonFile: string;
  audioSize: number;
  jsonSize: number;
}

interface JsonData {
  title?: string;
  description?: string;
  transcript?: Array<{
    start: number;
    end: number;
    text: string;
  }>;
}

class PodcastBatchUploader {
  private scanPath: string;
  private db: any;
  private r2Bucket: any;

  constructor(scanPath: string, db: any, r2Bucket: any) {
    this.scanPath = scanPath;
    this.db = db;
    this.r2Bucket = r2Bucket;
  }

  async scanFiles(): Promise<PodcastFile[]> {
    if (!fs.existsSync(this.scanPath)) {
      throw new Error(`扫描路径不存在: ${this.scanPath}`);
    }

    const files = fs.readdirSync(this.scanPath);
    const mp3Files = files.filter(f => f.endsWith('.mp3') && !f.startsWith('.'));
    const jsonFiles = files.filter(f => f.endsWith('.json') && !f.startsWith('.'));

    const matchedFiles: PodcastFile[] = [];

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

  async uploadToR2(filePath: string, key: string): Promise<void> {
    const fileContent = fs.readFileSync(filePath);
    await this.r2Bucket.put(key, fileContent);
  }

  async processFile(file: PodcastFile, seriesId: string): Promise<void> {
    console.log(`处理文件: ${file.baseName}`);

    // 读取JSON数据
    const jsonContent = fs.readFileSync(file.jsonFile, 'utf-8');
    const jsonData: JsonData = JSON.parse(jsonContent);

    // 生成R2存储键
    const audioKey = `podcasts/${seriesId}/${file.baseName}.mp3`;
    const transcriptKey = `podcasts/${seriesId}/${file.baseName}.json`;

    // 上传到R2
    await this.uploadToR2(file.audioFile, audioKey);
    await this.uploadToR2(file.jsonFile, transcriptKey);

    // 插入剧集记录
    await this.db.insert(podcastEpisodes).values({
      id: crypto.randomUUID(),
      seriesId: seriesId,
      title: jsonData.title || file.baseName,
      description: jsonData.description || '',
      audioUrl: audioKey,
      transcriptUrl: transcriptKey,
      duration: 0, // 需要从音频文件获取
      episodeNumber: 0, // 需要计算
      createdAt: new Date(),
      updatedAt: new Date()
    });

    console.log(`✅ 完成: ${file.baseName}`);
  }

  async processBatch(seriesName: string): Promise<void> {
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
      let series = await this.db.select().from(podcastSeries).where(eq(podcastSeries.title, seriesName)).get();
      
      if (!series) {
        const seriesId = crypto.randomUUID();
        await this.db.insert(podcastSeries).values({
          id: seriesId,
          title: seriesName,
          description: `批量上传的播客系列: ${seriesName}`,
          coverImageUrl: '',
          createdAt: new Date(),
          updatedAt: new Date()
        });
        series = { id: seriesId };
        console.log(`创建新系列: ${seriesName}`);
      } else {
        console.log(`使用现有系列: ${seriesName}`);
      }

      // 创建任务记录
      const taskId = crypto.randomUUID();
      await this.db.insert(taskQueue).values({
        id: taskId,
        type: 'batch_upload',
        status: 'processing',
        data: JSON.stringify({ seriesId: series.id, fileCount: files.length }),
        createdAt: new Date(),
        updatedAt: new Date()
      });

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
      await this.db.update(taskQueue)
        .set({
          status: failed === 0 ? 'completed' : 'failed',
          data: JSON.stringify({ 
            seriesId: series.id, 
            fileCount: files.length,
            processed,
            failed
          }),
          updatedAt: new Date()
        })
        .where(eq(taskQueue.id, taskId));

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
    console.log('使用方法: npm run batch-upload <扫描路径> <系列名称>');
    console.log('示例: npm run batch-upload /path/to/podcast/files "我的播客系列"');
    process.exit(1);
  }

  const [scanPath, seriesName] = args;

  try {
    console.log('注意: 此脚本需要在Cloudflare Workers环境中运行以获得完整功能');
    console.log('当前运行在测试模式，只扫描文件而不真实上传到数据库和存储');

    // 测试模式：只扫描文件，不上传
    const testUploader = new PodcastBatchUploader(scanPath, null, null);
    const files = await testUploader.scanFiles();

    console.log(`\n找到 ${files.length} 个匹配的文件对:`);
    files.forEach(file => {
      console.log(`- ${file.baseName}`);
      console.log(`  音频: ${file.audioFile} (${formatFileSize(file.audioSize)})`);
      console.log(`  字幕: ${file.jsonFile} (${formatFileSize(file.jsonSize)})`);
    });

    if (files.length > 0) {
      console.log(`\n要执行完整上传，请部署到Cloudflare Workers环境`);
      console.log('或使用 wrangler dev 命令在本地环境中运行');
    }

  } catch (error) {
    console.error('执行失败:', error);
    process.exit(1);
  }
}

// 格式化文件大小
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

if (require.main === module) {
  main();
}

export { PodcastBatchUploader };