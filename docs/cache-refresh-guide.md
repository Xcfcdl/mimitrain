# 缓存刷新机制指南

## 概述

本文档描述了 Mimi-Train 应用中的缓存刷新机制，确保管理后台上传新内容后，会员端能够立即看到更新，无需手动刷新页面。

## 核心机制

### 1. 缓存架构

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   管理后台     │    │   缓存刷新工具  │    │   会员端 Store  │
│                │    │                │    │                │
│ • 文件上传     │───▶│ • refreshCache  │───▶│ • seriesStore  │
│ • 批量上传     │    │ • 刷新策略      │    │ • materialsMap  │
│ • 数据操作     │    │ • 错误处理      │    │ • 内存缓存      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 2. 主要组件

#### 2.1 缓存刷新工具 (`src/lib/cache-refresh.ts`)
- `refreshAppCache()`: 通用缓存刷新函数
- `refreshAfterUpload()`: 上传后专用缓存刷新
- `refreshAfterEdit()`: 编辑后专用缓存刷新
- `refreshAfterDelete()`: 删除后专用缓存刷新

#### 2.2 系列Store (`src/store/seriesStore.ts`)
- `invalidateAllMaterials()`: 失效所有材料缓存
- `invalidateSeriesMaterials()`: 失效指定系列的材料缓存
- `fetchSeries()`: 重新获取系列列表
- `fetchCurrentSeries()`: 重新获取当前系列

## 使用方式

### 1. 在管理后台中使用

#### 文件上传完成
```typescript
import { refreshAfterUpload } from '@/lib/cache-refresh';

const handleUploadComplete = async (files: any[]) => {
  try {
    await refreshAfterUpload('audio', { files });
    // 其他刷新逻辑...
  } catch (error) {
    console.error('缓存刷新失败:', error);
  }
};
```

#### 批量上传完成
```typescript
const handleBatchUploadComplete = async (results: any) => {
  try {
    await refreshAfterUpload('batch', results);
    // 其他刷新逻辑...
  } catch (error) {
    console.error('缓存刷新失败:', error);
  }
};
```

### 2. 在组件中使用

#### 使用回调函数
```typescript
import { getCacheRefreshHandlers } from '@/lib/cache-refresh';

const handlers = getCacheRefreshHandlers();

// 在组件中使用
<FileUpload
  onUploadComplete={handlers.onUploadComplete}
/>
```

#### 手动刷新
```typescript
import { refreshAppCache } from '@/lib/cache-refresh';

// 刷新所有缓存
await refreshAppCache({ refreshAll: true });

// 选择性刷新
await refreshAppCache({
  refreshSeries: true,
  refreshMaterials: false
});
```

## 缓存刷新策略

### 上传操作
- **单个文件上传**: 刷新所有相关缓存
- **批量上传**: 刷新所有缓存
- **播客上传**: 刷新所有缓存

### 编辑操作
- **系列编辑**: 刷新系列列表和当前系列
- **材料编辑**: 刷新材料缓存
- **分类编辑**: 刷新所有缓存

### 删除操作
- **系列删除**: 刷新所有缓存
- **材料删除**: 刷新材料缓存
- **分类删除**: 刷新所有缓存

## 错误处理

### 1. 缓存刷新失败
- 记录错误日志
- 降级到手动刷新机制
- 不影响主要功能流程

### 2. 网络错误
- 重试机制
- 本地缓存失效
- 用户提示

## 测试验证

### 1. 运行测试
```typescript
import { runCacheRefreshTests } from '@/lib/test-cache-refresh';

// 在浏览器控制台中运行
await runCacheRefreshTests();
```

### 2. 验证步骤
1. 在管理后台上传新文件
2. 检查会员端系列列表是否立即更新
3. 检查材料列表是否立即更新
4. 检查训练页面是否能访问新内容

## 最佳实践

### 1. 及时刷新
- 在数据变更后立即刷新相关缓存
- 避免批量操作后的延迟刷新

### 2. 选择性刷新
- 根据操作类型选择合适的刷新策略
- 避免不必要的全量刷新

### 3. 错误恢复
- 提供降级方案
- 确保核心功能不受影响

### 4. 性能考虑
- 避免频繁刷新
- 使用防抖机制

## 故障排除

### 1. 缓存未刷新
- 检查网络连接
- 验证 API 端点响应
- 查看 Store 状态

### 2. 刷新后数据不一致
- 检查数据库同步
- 验证 API 返回数据
- 确认刷新策略

### 3. 性能问题
- 检查刷新频率
- 优化查询性能
- 考虑缓存策略

## 监控和日志

### 1. 关键指标
- 缓存刷新成功率
- 刷新响应时间
- 失败率统计

### 2. 日志级别
- **INFO**: 正常刷新操作
- **WARN**: 刷新延迟或失败
- **ERROR**: 刷新异常

### 3. 监控建议
- 设置告警阈值
- 定期检查缓存状态
- 监控用户体验

## 总结

缓存刷新机制是确保数据一致性的关键功能。通过合理的刷新策略和错误处理，可以确保用户始终看到最新的数据内容。

如需更多信息或遇到问题，请参考相关代码文件或联系开发团队。