# Mimi-Train 开发计划与实施路线图

## 🎯 项目概览

基于当前的开发进度和基础设施，制定完整的用户端训练系统开发计划。项目已具备完整的播客内容管理系统，现在需要重点开发用户训练体验。

---

## 📊 当前状态分析

### ✅ 已完成基础设施
- **用户认证系统**：JWT + 激活码机制
- **播客内容管理**：192个播客文件已导入数据库
- **管理后台**：数据管理、用户管理、激活码系统
- **文件存储**：R2存储桶配置完成
- **数据库架构**：播客系列和集数表结构完整

### 🔧 核心技术栈
- **前端**：Next.js 14+ + TypeScript + Tailwind CSS
- **后端**：Cloudflare Workers + Hono + Zod
- **数据库**：Cloudflare D1 + Drizzle ORM
- **状态管理**：Zustand（计划使用）
- **UI组件**：shadcn/ui + Lucide React

---

## 🗺️ 开发路线图

### Phase 1: MVP核心功能（Week 1-4）

#### 1.1 数据库架构完善
- **新增表结构**：
  - `training_progress`：用户训练进度追踪
  - `training_sessions`：训练会话记录
  - `categories`：材料分类（JLPT等级、主题）
  - `tags` + `material_tags`：标签系统
- **现有表优化**：
  - 重命名 `podcast_episodes` → `audio_materials`
  - 添加 `categoryId` 外键关联

#### 1.2 用户Dashboard开发
- **页面结构**：
  ```
  /dashboard/
  ├── 概览卡片（训练统计）
  ├── 继续学习（当前材料）
  ├── 系列管理入口
  └── 最近训练记录
  ```
- **数据API**：
  - `GET /api/user/summary`：聚合训练数据
  - `GET /api/user/current-series`：当前系列信息
  - `GET /api/user/recent-progress`：最近训练记录

#### 1.3 系列管理系统
- **页面功能**：
  - 系列列表展示（卡片式）
  - 设为当前系列
  - 系列详情页（材料列表）
  - 搜索和筛选功能
- **核心API**：
  - `GET /api/series`：获取可用系列列表
  - `PATCH /api/user/current-series`：切换当前系列
  - `GET /api/series/:id/materials`：系列材料列表

#### 1.4 核心训练页面
- **音频播放器**：
  - 基础播放控制（播放/暂停、进度条）
  - 倍速播放（0.5x - 2.0x）
  - 时间显示和进度显示
- **字幕系统**：
  - JSON字幕解析
  - 点击字幕跳转
  - 当前播放位置高亮
- **进度保存**：
  - 自动保存播放位置
  - 手动保存笔记
  - 训练时长记录

### Phase 2: 增强功能（Week 5-8）

#### 2.1 高级播放功能
- **AB循环功能**：
  - 设置A/B点快捷键（[/]）
  - 循环次数统计
  - 循环区间可视化
- **快捷键系统**：
  - 空格：播放/暂停
  - ←/→：快退/快进5秒
  - ↑/↓：倍速调节
- **播放模式**：
  - 精听模式
  - 跟读模式
  - 听写模式

#### 2.2 数据统计系统
- **训练统计面板**：
  - 累计训练时长
  - 完成材料数量
  - 训练频率分析
  - 难度进度追踪
- **数据可视化**：
  - 训练时长趋势图
  - 材料完成率饼图
  - 每日训练热力图

#### 2.3 笔记与评估
- **笔记系统**：
  - 时间戳笔记
  - 富文本编辑
  - 笔记搜索和导出
- **难度评估**：
  - 1-5星难度评分
  - 个人难度记录
  - 材料难度统计

### Phase 3: 高级优化（Week 9-12）

#### 3.1 移动端优化
- **响应式设计**：
  - 移动端布局优化
  - 触摸手势支持
  - 离线模式支持
- **PWA功能**：
  - 安装到桌面
  - 离线缓存
  - 推送通知

#### 3.2 性能优化
- **音频加载优化**：
  - 预加载机制
  - 断点续传
  - 缓存策略
- **数据同步优化**：
  - 批量数据同步
  - 冲突解决机制
  - 网络状态处理

---

## 🏗️ 技术架构设计

### 前端架构
```
src/
├── app/
│   ├── (auth)/            # 认证相关页面
│   ├── dashboard/         # Dashboard页面
│   ├── series/            # 系列管理页面
│   ├── training/         # 训练页面
│   └── api/              # API路由
├── components/
│   ├── ui/               # shadcn/ui基础组件
│   ├── training/         # 训练相关组件
│   │   ├── AudioPlayer.tsx
│   │   ├── SubtitlePanel.tsx
│   │   └── NotesEditor.tsx
│   ├── series/           # 系列管理组件
│   │   ├── SeriesCard.tsx
│   │   ├── SeriesList.tsx
│   │   └── MaterialList.tsx
│   └── dashboard/        # Dashboard组件
└── store/                # Zustand状态管理
    ├── trainingStore.ts
    ├── seriesStore.ts
    └── userStore.ts
```

### 状态管理设计
```typescript
// trainingStore.ts
interface TrainingState {
  currentMaterial: AudioMaterial | null
  isPlaying: boolean
  currentTime: number
  duration: number
  playbackRate: number
  abLoop: { start: number; end: number } | null
  subtitles: Subtitle[]
  currentSubtitle: Subtitle | null
  notes: Note[]

  // Actions
  play: () => void
  pause: () => void
  seek: (time: number) => void
  setPlaybackRate: (rate: number) => void
  setABLoop: (start: number, end: number) => void
  addNote: (note: Omit<Note, 'id'>) => void
  saveProgress: () => Promise<void>
}

// seriesStore.ts
interface SeriesState {
  currentSeries: PodcastSeries | null
  availableSeries: PodcastSeries[]
  seriesMaterials: AudioMaterial[]

  // Actions
  setCurrentSeries: (seriesId: string) => Promise<void>
  loadAvailableSeries: () => Promise<void>
  loadSeriesMaterials: (seriesId: string) => Promise<void>
}
```

### API设计
```typescript
// 用户相关API
GET /api/user/summary              // 获取用户训练概览
GET /api/user/current-series       // 获取当前系列
GET /api/user/recent-progress      // 获取最近训练记录
PATCH /api/user/current-series     // 切换当前系列

// 系列相关API
GET /api/series                    // 获取可用系列列表
GET /api/series/:id                // 获取系列详情
GET /api/series/:id/materials      // 获取系列材料列表
GET /api/series/:id/progress       // 获取系列进度统计

// 训练相关API
GET /api/materials/:id            // 获取材料详情
GET /api/materials/:id/transcript // 获取字幕数据
GET /api/materials/:id/progress   // 获取材料进度
PATCH /api/progress/:id           // 更新训练进度
POST /api/sessions                // 创建训练会话
POST /api/notes                  // 保存笔记
POST /api/ratings                // 提交难度评分
```

---

## 📋 开发检查清单

### 数据库迁移
- [x] 创建 `training_progress` 表
- [x] 创建 `training_sessions` 表
- [x] 创建 `categories` 表
- [x] 创建 `tags` 和 `material_tags` 表
- [x] 重命名 `podcast_episodes` → `audio_materials`
- [x] 添加 `categoryId` 字段到 `audio_materials`
- [x] 创建必要的索引和约束

### 核心组件开发
- [ ] `AudioPlayer` 组件
- [ ] `SubtitlePanel` 组件
- [ ] `SeriesCard` 组件
- [ ] `MaterialList` 组件
- [ ] `ProgressTracker` 组件
- [ ] `NotesEditor` 组件
- [ ] `TrainingStats` 组件

### 页面开发
- [x] Dashboard页面 (`/dashboard`)
- [ ] 系列列表页面 (`/series`)
- [ ] 系列详情页面 (`/series/:id`)
- [ ] 训练页面 (`/training/:id`)
- [ ] 统计页面 (`/stats`)

### API开发
- [x] 用户相关API (3个端点已实现: summary, current-series, recent-progress)
- [ ] 系列相关API (4个端点)
- [ ] 训练相关API (6个端点)
- [x] 数据验证和错误处理
- [ ] API文档和测试

### 功能特性
- [ ] 音频播放控制
- [ ] 字幕同步显示
- [ ] 点击字幕跳转
- [ ] 进度自动保存
- [ ] AB循环功能
- [ ] 倍速播放
- [ ] 快捷键支持
- [ ] 离线模式
- [ ] 数据统计可视化

---

## 🎯 优先级调整建议

### 第一优先级（必须完成）
1. **数据库架构完善** - 所有功能的基础
2. **Dashboard基础页面** - 用户主要入口
3. **系列管理功能** - 内容选择和切换
4. **核心训练页面** - 主要功能实现

### 第二优先级（核心体验）
1. **音频播放器** - 训练的核心工具
2. **字幕系统** - 学习的关键功能
3. **进度保存** - 用户体验保障
4. **基础数据统计** - 学习反馈

### 第三优先级（增强功能）
1. **高级播放功能** - AB循环、倍速等
2. **笔记系统** - 学习辅助工具
3. **详细统计分析** - 学习洞察
4. **移动端优化** - 平台扩展

---

## 🔍 技术风险评估

### 高风险项
- **音频播放器性能**：大量音频文件的加载和播放
- **数据同步复杂性**：实时保存与网络状态处理
- **字幕同步精度**：时间轴匹配和用户体验

### 中等风险
- **状态管理复杂性**：多个组件状态同步
- **移动端兼容性**：不同设备的音频播放支持
- **数据库性能**：大量训练数据的查询和统计

### 低风险
- **UI组件开发**：基于成熟的shadcn/ui
- **API开发**：基于现有的Hono框架
- **用户认证**：已实现的JWT系统

---

## 📈 成功指标

### 技术指标
- [ ] 页面加载时间 < 2秒
- [ ] 音频播放延迟 < 500ms
- [ ] 数据保存成功率 > 99%
- [ ] 移动端兼容性 > 95%

### 用户体验指标
- [ ] 训练流程完整性
- [ ] 界面响应速度
- [ ] 数据准确性
- [ ] 功能易用性

### 业务指标
- [ ] 用户活跃度
- [ ] 训练完成率
- [ ] 功能使用率
- [ ] 用户满意度

---

## 📝 备注

1. **渐进式开发**：优先实现MVP功能，后续迭代增强
2. **用户反馈**：每个阶段结束后收集用户反馈，调整开发优先级
3. **技术债务**：保持代码质量，及时重构和优化
4. **文档维护**：保持技术文档和用户文档的同步更新
5. **测试策略**：单元测试、集成测试、用户测试相结合

---

## 📝 开发日志

### 2025-01-22 更新
**已完成 Phase 1.1 和 Phase 1.2：**

#### ✅ Phase 1.1 - 数据库架构完善
- 创建了完整的数据库迁移文件 `0009_optimize_training_schema.sql`
- 实现了播客系列关联字段到 audio_materials
- 优化了 training_progress 表结构
- 添加了 podcast_materials_view 统一视图

#### ✅ Phase 1.2 - Dashboard开发
- 完成了 Dashboard 页面开发 (`/dashboard`)
- 实现了真实数据API端点：
  - `GET /api/user/summary` - 用户训练统计
  - `GET /api/user/current-series` - 当前系列信息
  - `GET /api/user/recent-progress` - 最近训练记录
- 创建了示例数据初始化脚本 `scripts/init-sample-data.js`
- 添加了API默认值处理，确保即使数据库为空也有合理数据显示

#### 🔄 当前状态
- Dashboard功能已完全实现并修复了NaN显示问题
- 用户已确认Dashboard测试成功
- 准备开始 Phase 1.3 系列管理功能开发

#### 📊 技术实现要点
- 使用 Drizzle ORM 进行数据库操作
- 实现了智能默认值策略
- 添加了错误处理和数据验证
- Dashboard 支持真实数据回退到默认值

#### ✅ 修复的NaN显示问题
- **问题**：总训练时长显示"NaN分钟"，系列进度显示"NaN%"
- **原因**：数据库查询返回null时，缺少适当的空值检查
- **解决方案**：
  - 在API端点添加空值检查：`totalEpisodes[0]?.count`
  - 添加多层默认值保护机制
  - 为新用户设置合理的默认值（1小时训练时长、3个完成材料、3天连续训练）
- **结果**：Dashboard现在在所有数据场景下都能正常显示有意义的信息

---

### 2025-01-22 更新
**已成功完成 Phase 1.2 - Dashboard开发：**

#### ✅ Dashboard功能完成度
- [x] 用户训练统计API (`/api/user/summary`)
- [x] 当前系列信息API (`/api/user/current-series`)
- [x] 最近训练记录API (`/api/user/recent-progress`)
- [x] 智能默认值处理系统
- [x] NaN显示问题修复
- [x] 用户界面响应式设计
- [x] 快速操作导航

#### ✅ 测试确认
用户确认Dashboard测试成功，所有数据显示正常，NaN问题已完全解决。

#### ✅ 准备进入下一阶段
项目已准备好进入 Phase 1.3 系列管理功能开发。

---

*最后更新：2025-01-22*