const fs = require('fs');
const path = require('path');

const MIKU_PODCAST_PATH = '/Volumes/U 盘/mikupodcast';

function scanDirectory(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) {
      console.log(`❌ 目录不存在: ${dirPath}`);
      return null;
    }

    const items = fs.readdirSync(dirPath);
    const result = {
      mp3Files: [],
      subtitleFiles: [],
      otherFiles: [],
      directories: []
    };

    items.forEach(item => {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        result.directories.push(item);
      } else {
        const ext = path.extname(item).toLowerCase();
        const basename = path.basename(item, ext);

        if (ext === '.mp3') {
          result.mp3Files.push({
            name: item,
            basename: basename,
            size: stat.size,
            path: fullPath
          });
        } else if (ext === '.srt' || ext === '.vtt' || ext === '.txt') {
          result.subtitleFiles.push({
            name: item,
            basename: basename,
            ext: ext,
            size: stat.size,
            path: fullPath
          });
        } else {
          result.otherFiles.push({
            name: item,
            ext: ext,
            size: stat.size
          });
        }
      }
    });

    return result;
  } catch (error) {
    console.error(`扫描目录时出错: ${error.message}`);
    return null;
  }
}

function analyzeFileMatching(mp3Files, subtitleFiles) {
  const matches = [];
  const unmatchedMp3 = [];
  const unmatchedSubtitles = [];

  mp3Files.forEach(mp3 => {
    const matchingSubtitles = subtitleFiles.filter(sub => 
      sub.basename === mp3.basename || 
      sub.basename.includes(mp3.basename) ||
      mp3.basename.includes(sub.basename)
    );

    if (matchingSubtitles.length > 0) {
      matches.push({
        mp3: mp3,
        subtitles: matchingSubtitles
      });
    } else {
      unmatchedMp3.push(mp3);
    }
  });

  subtitleFiles.forEach(sub => {
    const hasMatch = matches.some(match => 
      match.subtitles.some(s => s.name === sub.name)
    );
    if (!hasMatch) {
      unmatchedSubtitles.push(sub);
    }
  });

  return {
    matches,
    unmatchedMp3,
    unmatchedSubtitles
  };
}

function formatFileSize(bytes) {
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  if (bytes === 0) return '0 Bytes';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}

function main() {
  console.log('🔍 扫描Miku播客目录...');
  console.log(`目录路径: ${MIKU_PODCAST_PATH}`);
  console.log('='.repeat(60));

  // 扫描主目录
  const mainScan = scanDirectory(MIKU_PODCAST_PATH);
  if (!mainScan) return;

  console.log(`\n📁 主目录内容:`);
  console.log(`- 子目录: ${mainScan.directories.length}个`);
  console.log(`- MP3文件: ${mainScan.mp3Files.length}个`);
  console.log(`- 字幕文件: ${mainScan.subtitleFiles.length}个`);
  console.log(`- 其他文件: ${mainScan.otherFiles.length}个`);

  if (mainScan.directories.length > 0) {
    console.log(`\n📂 子目录列表:`);
    mainScan.directories.forEach(dir => {
      console.log(`  - ${dir}`);
    });
  }

  // 扫描mp3和subtitle子目录
  let allMp3Files = [...mainScan.mp3Files];
  let allSubtitleFiles = [...mainScan.subtitleFiles];

  ['mp3', 'subtitle', 'subtitles'].forEach(dirName => {
    if (mainScan.directories.includes(dirName)) {
      console.log(`\n🎵 扫描 ${dirName} 目录...`);
      const subScan = scanDirectory(path.join(MIKU_PODCAST_PATH, dirName));
      if (subScan) {
        console.log(`  - MP3文件: ${subScan.mp3Files.length}个`);
        console.log(`  - 字幕文件: ${subScan.subtitleFiles.length}个`);
        allMp3Files.push(...subScan.mp3Files);
        allSubtitleFiles.push(...subScan.subtitleFiles);
      }
    }
  });

  // 显示文件列表
  if (allMp3Files.length > 0) {
    console.log(`\n🎵 MP3文件列表 (${allMp3Files.length}个):`);
    allMp3Files.slice(0, 10).forEach((file, index) => {
      console.log(`  ${index + 1}. ${file.name} (${formatFileSize(file.size)})`);
    });
    if (allMp3Files.length > 10) {
      console.log(`  ... 还有 ${allMp3Files.length - 10} 个文件`);
    }
  }

  if (allSubtitleFiles.length > 0) {
    console.log(`\n📝 字幕文件列表 (${allSubtitleFiles.length}个):`);
    allSubtitleFiles.slice(0, 10).forEach((file, index) => {
      console.log(`  ${index + 1}. ${file.name} (${formatFileSize(file.size)}, ${file.ext})`);
    });
    if (allSubtitleFiles.length > 10) {
      console.log(`  ... 还有 ${allSubtitleFiles.length - 10} 个文件`);
    }
  }

  // 分析文件匹配
  console.log(`\n🔗 分析文件匹配关系...`);
  const matching = analyzeFileMatching(allMp3Files, allSubtitleFiles);

  console.log(`\n✅ 匹配结果:`);
  console.log(`- 成功匹配: ${matching.matches.length}对`);
  console.log(`- 未匹配MP3: ${matching.unmatchedMp3.length}个`);
  console.log(`- 未匹配字幕: ${matching.unmatchedSubtitles.length}个`);

  if (matching.matches.length > 0) {
    console.log(`\n📋 匹配详情 (前10个):`);
    matching.matches.slice(0, 10).forEach((match, index) => {
      console.log(`  ${index + 1}. ${match.mp3.name}`);
      match.subtitles.forEach(sub => {
        console.log(`     ↳ ${sub.name}`);
      });
    });
  }

  if (matching.unmatchedMp3.length > 0) {
    console.log(`\n❌ 未匹配的MP3文件:`);
    matching.unmatchedMp3.slice(0, 5).forEach(file => {
      console.log(`  - ${file.name}`);
    });
  }

  if (matching.unmatchedSubtitles.length > 0) {
    console.log(`\n❌ 未匹配的字幕文件:`);
    matching.unmatchedSubtitles.slice(0, 5).forEach(file => {
      console.log(`  - ${file.name}`);
    });
  }

  // 检查字幕文件内容格式
  if (allSubtitleFiles.length > 0) {
    console.log(`\n🔍 检查字幕文件格式...`);
    const sampleSubtitle = allSubtitleFiles[0];
    try {
      const content = fs.readFileSync(sampleSubtitle.path, 'utf8');
      const firstLines = content.split('\n').slice(0, 10).join('\n');
      
      console.log(`\n📄 示例字幕文件内容 (${sampleSubtitle.name}):`);
      console.log('─'.repeat(40));
      console.log(firstLines);
      console.log('─'.repeat(40));
      
      // 判断格式
      if (content.includes('-->')) {
        console.log('✅ 检测到SRT格式');
      } else if (content.includes('WEBVTT')) {
        console.log('✅ 检测到VTT格式');
      } else {
        console.log('❓ 未知字幕格式');
      }
    } catch (error) {
      console.log(`❌ 读取字幕文件失败: ${error.message}`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('扫描完成！');
}

if (require.main === module) {
  main();
}

module.exports = { scanDirectory, analyzeFileMatching };