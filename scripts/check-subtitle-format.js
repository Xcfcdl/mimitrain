const fs = require('fs');
const path = require('path');

const SUBTITLE_PATH = '/Volumes/U 盘/mikupodcast/subtitle';

function checkSubtitleFormats() {
  try {
    const files = fs.readdirSync(SUBTITLE_PATH);
    
    // 过滤掉隐藏文件（以._开头的文件）
    const normalFiles = files.filter(f => !f.startsWith('._'));
    
    // 找到不同类型的文件
    const charJsonFiles = normalFiles.filter(f => f.endsWith('_char.json'));
    const fullJsonFiles = normalFiles.filter(f => f.endsWith('_full.json'));
    const srtFiles = normalFiles.filter(f => f.endsWith('.srt'));
    const vttFiles = normalFiles.filter(f => f.endsWith('.vtt'));
    
    console.log('📊 字幕文件统计 (排除隐藏文件):');
    console.log(`- 字级JSON文件: ${charJsonFiles.length}个`);
    console.log(`- 完整JSON文件: ${fullJsonFiles.length}个`);
    console.log(`- SRT文件: ${srtFiles.length}个`);
    console.log(`- VTT文件: ${vttFiles.length}个`);
    
    // 检查第一个字级JSON文件
    if (charJsonFiles.length > 0) {
      const charFile = charJsonFiles[0];
      console.log(`\n🔍 检查字级JSON文件: ${charFile}`);
      
      try {
        const content = fs.readFileSync(path.join(SUBTITLE_PATH, charFile), 'utf8');
        const data = JSON.parse(content);
        
        console.log('📋 字级JSON结构:');
        console.log(`- 数据类型: ${typeof data}`);
        console.log(`- 是否为数组: ${Array.isArray(data)}`);
        
        if (Array.isArray(data)) {
          console.log(`- 数组长度: ${data.length}`);
          if (data.length > 0) {
            console.log('- 第一个元素结构:');
            console.log(JSON.stringify(data[0], null, 2));
            
            if (data.length > 1) {
              console.log('- 第二个元素结构:');
              console.log(JSON.stringify(data[1], null, 2));
            }
          }
        } else {
          console.log('- 对象键:');
          console.log(Object.keys(data));
          if (data.segments && Array.isArray(data.segments)) {
            console.log(`- segments数组长度: ${data.segments.length}`);
            if (data.segments.length > 0) {
              console.log('- 第一个segment结构:');
              console.log(JSON.stringify(data.segments[0], null, 2));
            }
          }
        }
      } catch (error) {
        console.log(`❌ 解析JSON失败: ${error.message}`);
        // 显示文件的前几行来调试
        try {
          const content = fs.readFileSync(path.join(SUBTITLE_PATH, charFile), 'utf8');
          console.log('文件前200个字符:');
          console.log(content.substring(0, 200));
        } catch (e) {
          console.log('无法读取文件内容');
        }
      }
    }
    
    // 检查第一个完整JSON文件
    if (fullJsonFiles.length > 0) {
      const fullFile = fullJsonFiles[0];
      console.log(`\n🔍 检查完整JSON文件: ${fullFile}`);
      
      try {
        const content = fs.readFileSync(path.join(SUBTITLE_PATH, fullFile), 'utf8');
        const data = JSON.parse(content);
        
        console.log('📋 完整JSON结构:');
        console.log(`- 数据类型: ${typeof data}`);
        console.log('- 对象键:');
        console.log(Object.keys(data));
        
        if (data.segments && Array.isArray(data.segments)) {
          console.log(`- segments数组长度: ${data.segments.length}`);
          if (data.segments.length > 0) {
            console.log('- 第一个segment结构:');
            console.log(JSON.stringify(data.segments[0], null, 2));
          }
        }
      } catch (error) {
        console.log(`❌ 解析JSON失败: ${error.message}`);
      }
    }
    
    // 分析文件命名规则
    console.log('\n🏷️ 文件命名规则分析:');
    
    // 提取基础名称
    const baseNames = new Set();
    charJsonFiles.forEach(file => {
      const baseName = file.replace('_char.json', '');
      baseNames.add(baseName);
    });
    
    console.log(`- 发现 ${baseNames.size} 个不同的基础名称`);
    
    // 检查每个基础名称对应的文件
    const sampleBaseName = Array.from(baseNames)[0];
    if (sampleBaseName) {
      console.log(`\n📝 示例基础名称: ${sampleBaseName}`);
      console.log('对应的文件:');
      
      const relatedFiles = normalFiles.filter(f => f.startsWith(sampleBaseName));
      relatedFiles.forEach(file => {
        const filePath = path.join(SUBTITLE_PATH, file);
        const stat = fs.statSync(filePath);
        console.log(`  - ${file} (${Math.round(stat.size / 1024)}KB)`);
      });
    }
    
    // 分析MP3文件对应关系
    console.log('\n🎵 分析MP3文件对应关系:');
    const mp3Path = '/Volumes/U 盘/mikupodcast/mp3';
    try {
      const mp3Files = fs.readdirSync(mp3Path).filter(f => f.endsWith('.mp3') && !f.startsWith('._'));
      console.log(`MP3文件数量: ${mp3Files.length}`);
      
      // 检查前几个MP3文件的对应关系
      mp3Files.slice(0, 5).forEach(mp3File => {
        const baseName = mp3File.replace('.mp3', '');
        const matchingSubtitles = normalFiles.filter(f => f.includes(baseName));
        console.log(`\n${mp3File}:`);
        if (matchingSubtitles.length > 0) {
          matchingSubtitles.forEach(sub => {
            console.log(`  ✅ ${sub}`);
          });
        } else {
          console.log(`  ❌ 未找到匹配的字幕文件`);
        }
      });
    } catch (error) {
      console.log(`无法读取MP3目录: ${error.message}`);
    }
    
  } catch (error) {
    console.error(`❌ 扫描失败: ${error.message}`);
  }
}

checkSubtitleFormats();