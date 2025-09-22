import fs from 'fs';
import path from 'path';

// R2示例文件映射
const sampleFiles = [
  {
    localPath: './scripts/sample-files/jlpt-n5-self-introduction.json',
    r2Key: 'subtitles/jlpt-n5-self-introduction.json',
    contentType: 'application/json'
  },
  {
    localPath: './scripts/sample-files/nhk-weather-forecast.json',
    r2Key: 'subtitles/nhk-weather-forecast.json',
    contentType: 'application/json'
  },
  {
    localPath: './scripts/sample-files/spirited-away-dialogue.json',
    r2Key: 'subtitles/spirited-away-dialogue.json',
    contentType: 'application/json'
  }
];

// 上传文件到R2的函数
export async function uploadFileToR2(
  r2: R2Bucket,
  localFilePath: string,
  r2Key: string,
  contentType: string
): Promise<void> {
  try {
    const fileContent = fs.readFileSync(localFilePath);
    
    await r2.put(r2Key, fileContent, {
      httpMetadata: {
        contentType: contentType
      }
    });
    
    console.log(`✓ 文件上传成功: ${r2Key}`);
  } catch (error) {
    console.error(`✗ 文件上传失败 ${r2Key}:`, error);
    throw error;
  }
}

// 批量上传示例文件
export async function uploadSampleFilesToR2(r2: R2Bucket): Promise<void> {
  console.log('开始上传示例文件到R2...');
  
  for (const file of sampleFiles) {
    const fullPath = path.resolve(file.localPath);
    
    if (!fs.existsSync(fullPath)) {
      console.warn(`⚠️  文件不存在，跳过: ${fullPath}`);
      continue;
    }
    
    await uploadFileToR2(r2, fullPath, file.r2Key, file.contentType);
  }
  
  console.log('所有示例文件上传完成！');
}

// 创建占位音频文件信息（实际项目中应该是真实的音频文件）
export function createAudioPlaceholders(): void {
  console.log('注意：以下音频文件需要手动上传到R2:');
  console.log('- audio/jlpt-n5-self-introduction.mp3');
  console.log('- audio/nhk-weather-forecast.mp3');
  console.log('- audio/spirited-away-dialogue.mp3');
  console.log('');
  console.log('这些是示例数据中引用的音频文件路径。');
  console.log('在实际应用中，您需要准备相应的音频文件并上传到这些路径。');
}

// Cloudflare Workers环境中使用
export async function runR2Upload(env: any): Promise<void> {
  try {
    const r2 = env.BUCKET; // 假设R2 bucket绑定名为BUCKET
    
    await uploadSampleFilesToR2(r2);
    createAudioPlaceholders();
    
    console.log('R2文件上传任务完成！');
  } catch (error) {
    console.error('R2文件上传时出错:', error);
    throw error;
  }
}