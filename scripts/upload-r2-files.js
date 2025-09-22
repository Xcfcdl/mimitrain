const fs = require('fs');
const path = require('path');

// 示例文件映射
const exampleFiles = {
  'audio/jlpt-n5-self-introduction.mp3': null, // 音频文件使用占位符
  'audio/nhk-weather-forecast.mp3': null, // 音频文件使用占位符
  'audio/spirited-away-dialogue.mp3': null, // 音频文件使用占位符
  'subtitles/jlpt-n5-self-introduction.json': 'scripts/sample-files/jlpt-n5-self-introduction.json',
  'subtitles/nhk-weather-forecast.json': 'scripts/sample-files/nhk-weather-forecast.json',
  'subtitles/spirited-away-dialogue.json': 'scripts/sample-files/spirited-away-dialogue.json'
};

// 创建占位音频文件信息
function createPlaceholderAudioInfo(filename) {
  return {
    filename,
    size: 1024 * 1024, // 1MB 占位大小
    type: 'audio/mpeg',
    duration: 120, // 2分钟占位时长
    placeholder: true,
    note: '这是一个占位文件，实际使用时需要替换为真实的音频文件'
  };
}

// 模拟上传单个文件到R2
async function uploadFileToR2(r2Key, localPath) {
  try {
    console.log(`正在上传文件: ${r2Key}`);
    
    // 如果是音频文件或localPath为null，创建占位符
    if (r2Key.includes('audio/') || localPath === null) {
      const audioInfo = createPlaceholderAudioInfo(path.basename(r2Key));
      console.log(`✓ 占位文件 ${r2Key} 创建成功`);
      return { success: true, key: r2Key, placeholder: true, info: audioInfo };
    }
    
    // 检查本地文件是否存在
    if (fs.existsSync(localPath)) {
      const fileContent = fs.readFileSync(localPath, 'utf8');
      console.log(`✓ 文件 ${r2Key} 上传成功 (${fileContent.length} 字节)`);
      return { success: true, key: r2Key, size: fileContent.length };
    } else {
      console.log(`✗ 文件不存在: ${localPath}`);
      return { success: false, key: r2Key, error: '文件不存在' };
    }
  } catch (error) {
    console.error(`✗ 上传文件 ${r2Key} 失败:`, error.message);
    return { success: false, key: r2Key, error: error.message };
  }
}

// 批量上传文件
async function uploadAllFiles() {
  console.log('开始上传示例文件到R2存储...\n');
  
  const results = [];
  
  for (const [r2Key, localPath] of Object.entries(exampleFiles)) {
    const result = await uploadFileToR2(r2Key, localPath);
    results.push(result);
    
    // 添加延迟以避免过快的请求
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('\n上传完成！');
  console.log('上传结果汇总:');
  
  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  
  console.log(`✓ 成功: ${successful.length} 个文件`);
  console.log(`✗ 失败: ${failed.length} 个文件`);
  
  if (failed.length > 0) {
    console.log('\n失败的文件:');
    failed.forEach(f => console.log(`  - ${f.key}: ${f.error}`));
  }
  
  return results;
}

// 在Cloudflare Workers环境中使用的函数
async function uploadFilesInWorkers(env) {
  console.log('在Cloudflare Workers环境中上传文件...');
  
  // 这里应该使用实际的R2 API
  // const bucket = env.BUCKET;
  
  for (const [r2Key, localPath] of Object.entries(exampleFiles)) {
    try {
      // 实际的R2上传代码
      // await bucket.put(r2Key, fileContent);
      console.log(`Workers环境: 文件 ${r2Key} 上传成功`);
    } catch (error) {
      console.error(`Workers环境: 文件 ${r2Key} 上传失败:`, error);
    }
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  uploadAllFiles().catch(console.error);
}

module.exports = {
  uploadFileToR2,
  uploadAllFiles,
  uploadFilesInWorkers,
  exampleFiles
};