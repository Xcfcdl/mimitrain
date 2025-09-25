# 项目清理指南

## 📂 可清理文件清单

### 🔧 临时构建文件（安全删除）
```bash
# 清理 Wrangler 临时文件
rm -rf .wrangler/tmp/

# 清理 Next.js 缓存
rm -rf .next/cache/

# 清理开发日志
rm -f .next-dev.log

# 清理本地开发数据库（如存在）
rm -f dev.sqlite
```

### 📜 重复脚本文件（谨慎处理）
以下脚本有重复或过期的功能：

#### 保留的脚本（主要功能）
- ✅ `batch-upload-podcast.ts` - 主要的批量上传脚本
- ✅ `import-datas-to-r2-and-db.ts` - 数据导入脚本
- ✅ `migrate-podcast-data.ts` - 数据迁移脚本
- ✅ `seed-local.js` - 本地数据种子
- ✅ `init-sample-data.js` - 示例数据初始化

#### 可删除的重复脚本
- ❌ `batch-upload-podcasts.js` - JavaScript 版本，功能被 TS 版本替代
- ❌ `batch-upload.js` - 旧版本上传脚本
- ❌ `simple-upload.js` - 简化版本上传脚本
- ❌ `safe-upload.js` - 安全版本上传脚本
- ❌ `upload-via-wrangler.js` - wrangler 上传脚本
- ❌ `test-batch-upload.js` - 测试脚本
- ❌ `test-series-id.js` - 测试脚本

### 📖 过期文档（可删除）
```bash
# 备份文档
rm -f readme.backup.md

# 独立激活码系统（项目已集成）
# ⚠️ 删除前确认内部没有需要的密钥或逻辑
rm -rf activation_code_system/
```

## 🧹 执行清理命令

### 1. 安全清理（临时文件）
```bash
# 清理临时文件
rm -rf .wrangler/tmp/
rm -rf .next/cache/
rm -f .next-dev.log
rm -f dev.sqlite
```

### 2. 脚本清理（确认后执行）
```bash
# 删除重复的上传脚本
cd scripts/
rm batch-upload-podcasts.js
rm batch-upload.js
rm simple-upload.js
rm safe-upload.js
rm upload-via-wrangler.js
rm test-batch-upload.js
rm test-series-id.js
```

### 3. 文档清理（确认后执行）
```bash
# 删除备份文档
rm readme.backup.md

# 删除独立激活码系统（谨慎！）
rm -rf activation_code_system/
```

## ✅ 清理后验证

### 1. 验证项目构建
```bash
npm run build
npm run lint
```

### 2. 验证开发环境
```bash
npm run dev
npm run wrangler:dev
```

### 3. 验证脚本功能
```bash
# 测试主要上传脚本
npm run batch-upload --help

# 测试数据迁移
npm run db:migrate
```

## ⚠️ 注意事项

1. **备份重要数据** - 清理前确保重要数据已备份
2. **版本控制** - 确保所有文件都在 Git 版本控制中
3. **逐步清理** - 建议分步骤清理，每步验证功能正常
4. **测试确认** - 清理后进行全面测试

## 📊 清理收益

- **项目体积减少** - 删除重复和不必要的文件
- **维护复杂度降低** - 减少需要维护的脚本数量
- **开发体验提升** - 更清晰的项目结构
- **部署效率** - 减少不必要的文件传输