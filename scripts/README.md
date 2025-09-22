# 批量上传播客文件脚本

这些脚本用于批量上传 Mikupodcast 文件到数据库和存储系统。

## 文件说明

### 1. `batch-upload-podcast.ts`
- **功能**: 测试扫描脚本，只扫描文件不上传
- **用途**: 验证文件匹配情况，检查有多少个音频和字幕文件对

### 2. `batch-upload.js`
- **功能**: 完整的批量上传脚本，处理所有文件
- **用途**: 将播客文件信息插入数据库

### 3. `upload-via-wrangler.js`
- **功能**: 使用 wrangler 命令行上传文件的脚本
- **用途**: 真实上传文件到 R2 存储

## 使用方法

### 1. 测试扫描文件
```bash
npm run batch-upload "/Volumes/U 盘/mikupodcast/mp3" "Miku播客"
```

### 2. 批量插入数据库
```bash
node scripts/batch-upload.js "/Volumes/U 盘/mikupodcast/mp3" "Miku播客"
```

### 3. 上传文件到 R2 存储（可选）
```bash
node scripts/upload-via-wrangler.js "/Volumes/U 盘/mikupodcast/mp3" "Miku播客"
```

## 脚本特点

### 文件匹配规则
- 自动匹配 MP3 文件和对应的 JSON 字幕文件
- 支持 `{文件名}.json` 和 `{文件名}_full.json` 两种格式
- 跳过以 `.` 开头的隐藏文件

### 数据库操作
- 自动创建或使用现有的播客系列
- 正确处理特殊字符和 SQL 注入防护
- 自动设置集数编号和文件大小

### 错误处理
- 详细的错误信息和进度显示
- 失败文件统计和错误原因
- 防止重复处理

## 文件结构

```
/Volumes/U 盘/mikupodcast/mp3/
├── 121 What I felt..._81.mp3
├── 121 What I felt..._81_full.json
├── No 1 紹介..._201.mp3
├── No 1 紹介..._201_full.json
└── ...
```

## 数据库表结构

### podcast_series
- `id`: 系列唯一标识
- `title`: 系列标题
- `description`: 系列描述
- `language`: 语言 (默认 'ja')
- `total_episodes`: 总集数
- `cover_image_r2_key`: 封面图片键

### podcast_episodes
- `id`: 集数唯一标识
- `series_id`: 系列ID
- `episode_number`: 集数编号
- `title`: 标题
- `description`: 描述
- `audio_r2_key`: 音频文件R2键
- `transcript_r2_key`: 字幕文件R2键
- `duration_seconds`: 时长(秒)
- `file_size`: 文件大小
- `status`: 状态

## 注意事项

1. **数据库连接**: 确保本地 D1 数据库已正确配置
2. **文件路径**: 使用绝对路径，避免路径中包含特殊字符
3. **网络连接**: 如果上传到远程 R2，需要稳定的网络连接
4. **权限**: 确保有足够的数据库和存储权限
5. **备份数据**: 在大规模操作前建议备份数据库

## 故障排除

### 常见错误

1. **表不存在错误**
   - 运行 `npm run db:migrate` 创建数据库表

2. **权限错误**
   - 检查 wrangler 配置和登录状态
   - 确保有足够的操作权限

3. **SQL 语法错误**
   - 检查文件名是否包含特殊字符
   - 脚本会自动转义大部分字符

4. **网络超时**
   - 减少并发处理数量
   - 增加延迟间隔

### 调试方法

1. **查看日志**: 检查 wrangler 的详细输出
2. **分批处理**: 先处理少量文件测试
3. **检查数据**: 使用 wrangler d1 execute 查询数据库

## 性能优化

- 默认每处理一个文件暂停 1 秒，避免速率限制
- 可以调整延迟时间优化上传速度
- 大文件建议分批处理

## 扩展功能

脚本可以扩展以支持：
- 自动获取音频时长
- 批量上传封面图片
- 自动生成剧集描述
- 重复文件检测和跳过