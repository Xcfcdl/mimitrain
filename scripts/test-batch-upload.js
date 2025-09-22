const fs = require('fs');
const path = require('path');

// 测试批量上传脚本的功能
function testBatchUpload() {
  console.log('🧪 测试批量上传脚本功能');
  
  // 测试路径（请根据实际情况修改）
  const testPath = '/Volumes/U 盘/mikupodcast/mp3';
  
  console.log(`📁 扫描路径: ${testPath}`);
  
  if (!fs.existsSync(testPath)) {
    console.log('❌ 测试路径不存在，请修改 testPath 变量');
    console.log('💡 示例路径: /Volumes/USB/podcasts 或 /Users/username/podcasts');
    return;
  }
  
  try {
    const files = fs.readdirSync(testPath);
    const mp3Files = files.filter(f => f.endsWith('.mp3'));
    const jsonFiles = files.filter(f => f.endsWith('.json'));
    
    console.log(`🎵 找到 ${mp3Files.length} 个 MP3 文件`);
    console.log(`📄 找到 ${jsonFiles.length} 个 JSON 文件`);
    
    // 匹配文件对
    const matchedPairs = [];
    
    for (const mp3File of mp3Files) {
      const baseName = path.basename(mp3File, '.mp3');
      const jsonFile = jsonFiles.find(j => {
        const jsonBaseName = path.basename(j, '.json');
        return jsonBaseName === baseName || jsonBaseName === `${baseName}_full`;
      });
      
      if (jsonFile) {
        matchedPairs.push({ mp3: mp3File, json: jsonFile, baseName });
      }
    }
    
    console.log(`✅ 找到 ${matchedPairs.length} 个匹配的文件对:`);
    
    matchedPairs.slice(0, 5).forEach((pair, index) => {
      console.log(`  ${index + 1}. ${pair.baseName}`);
      console.log(`     音频: ${pair.mp3}`);
      console.log(`     数据: ${pair.json}`);
    });
    
    if (matchedPairs.length > 5) {
      console.log(`     ... 还有 ${matchedPairs.length - 5} 个文件对`);
    }
    
    // 验证JSON文件格式
    console.log('\n📋 验证JSON文件格式:');
    
    const samplePair = matchedPairs[0];
    if (samplePair) {
      try {
        const jsonPath = path.join(testPath, samplePair.json);
        const jsonContent = fs.readFileSync(jsonPath, 'utf-8');
        const jsonData = JSON.parse(jsonContent);
        
        console.log(`✅ JSON格式正确: ${samplePair.json}`);
        console.log(`   - 包含字段: ${Object.keys(jsonData).join(', ')}`);
        
        if (jsonData.transcript && Array.isArray(jsonData.transcript)) {
          console.log(`   - 转录条目: ${jsonData.transcript.length} 条`);
        }
        
      } catch (error) {
        console.log(`❌ JSON格式错误: ${samplePair.json}`);
        console.log(`   错误: ${error.message}`);
      }
    }
    
    console.log('\n🚀 准备就绪！可以使用以下命令运行批量上传:');
    console.log(`   node scripts/batch-upload-podcast.ts "${testPath}" "测试播客系列"`);
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

if (require.main === module) {
  testBatchUpload();
}

module.exports = { testBatchUpload };