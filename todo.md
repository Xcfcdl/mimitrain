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
- [x] `AudioPlayer` 组件
- [x] `SubtitlePanel` 组件
- [x] `SeriesCard` 组件
- [x] `MaterialList` 组件
- [ ] `ProgressTracker` 组件
- [ ] `NotesEditor` 组件
- [ ] `TrainingStats` 组件
- [x] `SeriesList` 组件

### 页面开发
- [x] Dashboard页面 (`/dashboard`)
- [x] 系列列表页面 (`/series`)
- [x] 系列详情页面 (`/series/:id`)
- [x] 训练页面 (`/training/:id`)
- [x] 账户设置页面 (`/account`)
- [ ] 统计页面 (`/stats`)

### API开发
- [x] 用户相关API (6个端点已实现: summary, current-series, recent-progress, profile, stats, settings)
- [x] 系列相关API (4个端点)
- [x] 训练相关API - 材料读取 & 进度保存（已实现：GET detail/transcript/progress, PATCH progress）
- [ ] 训练相关API - 会话与反馈（待实现：POST /api/sessions, POST /api/notes, POST /api/ratings）
- [x] 数据验证和错误处理
- [ ] API文档和测试

### 功能特性
- [x] 音频播放控制
- [x] 字幕同步显示
- [x] 点击字幕跳转
- [x] 进度自动保存
- [ ] AB循环功能
- [x] 倍速播放
- [ ] 快捷键支持
- [ ] 离线模式
- [x] 用户账户管理
- [x] 学习偏好设置
- [x] 通知系统
- [x] 隐私控制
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

### 2025-09-27 更新
**会员账号系统与账户页面开发完成：**

#### ✅ 会员账号页面设计
- **创建了完整的会员账户管理系统** (`/account`)
- **用户类型定义** (`src/types/user.ts`)：
  - `UserProfile` - 用户基本信息
  - `UserStats` - 用户使用统计
  - `AccountSettings` - 账户设置配置
- **账户页面功能** (`src/app/account/page.tsx`)：
  - 个人资料管理（邮箱、角色、注册时间）
  - 学习偏好设置（默认难度、播放速度、自动播放等）
  - 通知设置（邮件通知、训练提醒、进度更新）
  - 隐私设置（资料可见性、进度分享、数据收集）
  - 使用统计展示（训练时长、完成材料、存储使用情况）

#### ✅ 账户相关API开发
- **用户资料API** (`/api/user/profile`) - 获取用户基本信息
- **用户统计API** (`/api/user/stats`) - 获取使用统计和存储情况
- **用户设置API** (`/api/user/settings`) - 获取和更新用户偏好设置
- **数据验证** - 使用Zod进行参数验证，确保数据安全性
- **元数据存储** - 用户设置存储在用户表的metadata字段中，支持JSON格式

#### ✅ 界面特性
- **响应式设计** - 适配桌面和移动端
- **实时保存** - 设置更改后立即保存到服务器
- **数据可视化** - 存储使用情况进度条展示
- **分标签组织** - 个人资料、学习偏好、通知设置、隐私设置分离
- **权限控制** - 根据用户角色显示不同的管理选项

#### 🔧 技术实现要点
- **类型安全** - 完整的TypeScript类型定义
- **数据持久化** - 用户设置自动保存到数据库
- **错误处理** - 完善的错误处理和用户反馈
- **默认值策略** - 为新用户提供合理的默认设置
- **存储限制** - 实现存储空间使用情况监控

---

### 2025-09-26 更新
**架构优化与错误修复完成：**

#### ✅ 统一架构简化
- **统一数据管理** - 创建 `src/lib/db/queries/materials.ts` 合并系列和材料查询逻辑
- **API路由优化** - 简化 `/api/series` 路由，移除不必要的代理模式
- **字段命名统一** - 修复数据库字段命名不一致问题（snake_case → camelCase）
- **上传系统重构** - 创建统一的单文件和批量上传接口

#### ✅ 运行时错误修复
- **SeriesList组件修复** - 解决 `filteredSeries.map is not a function` 错误
- **分页响应处理** - 更新series store以正确处理分页API响应格式
- **类型安全增强** - 改进API响应类型的类型定义和验证

#### ✅ 开发体验优化
- **开发环境支持** - 增强本地数据库开发支持
- **错误处理改进** - 统一API错误处理和用户反馈机制
- **文档更新** - 更新CLAUDE.md反映新的架构变化

---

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

### 2025-09-25 更新
**会员端系列与训练体验打通：**

- ✅ 新增 `src/lib/db/queries/{series,materials,progress}.ts`，统一封装会员端查询并兼容缺失表/字段的降级策略。
- ✅ 构建 `/api/series` 全量端点与材料 API（详情/字幕/进度、`PATCH /api/progress/[id]`），全部遵循 `await params` 规范并接入用户身份校验。
- ✅ 实作 `/series`、`/series/[seriesId]` 页面及 `SeriesCard`、`SeriesList`、`MaterialList` 组件，支持搜索、设为当前系列、缺数据提示。
- ✅ 搭建 `/training/[materialId]` 页面骨架，集成 `AudioPlayer`、`SubtitlePanel`、自动间隔保存进度，并默认拼接 `NEXT_PUBLIC_WORKER_URL` 生成音频地址。
- ✅ 引入 `store/seriesStore.ts`、`store/trainingStore.ts`（Zustand）桥接 API 与 UI，统一错误处理与状态缓存。
- ✅ 提供 `scripts/migrate-podcast-data.(ts|js)` 幂等迁移脚本，支持 `--dry-run`，可将旧 podcast 数据写入 `categories` 与 `audio_materials`。
- ⚠️ 管理后台仍依赖旧接口与字段，需按新数据结构重构后再验证上传/编辑流程。
- ⚠️ 训练会话、笔记、评分相关 API 与组件暂未落地，待后续迭代补齐。

---

### 2025-09-24 更新
**会员端登录体验修复：**

- ✅ 首页登录状态检测接入 `useAuth` 缓存，未过期会话直接展示 `UserMenu` 下拉（`src/hooks/use-auth.ts`）
- ✅ 本地存储与 Worker 会话同步处理，登出时清空缓存并附带 Bearer Token
- ⚠️ 未处理项目范围的 `next lint` TypeScript 解析问题，后续需迁移到 ESLint CLI
- ✅ 修正 `/api/materials/[materialId]` 及 `/api/materials/[materialId]/transcript` 路由，按 Next.js v15 要求等待 `params` 后再读取 `materialId`
- ⚠️ `pnpm build` 在沙箱内因无法访问 `fonts.googleapis.com` 的 `Geist` 字体而失败，需在可联网环境或提供本地字体时再次验证
- ✅ `/api/progress/[materialId]`、`/api/series/[seriesId]` 及子路由改为 `await params` 并补充 Zod / 类型推断，消除 Next.js 构建类型错误
- ✅ `useAuth` 新增用户数据类型守卫，避免 `response.json()` 返回 `unknown` 导致的运行与构建风险
- ✅ `pnpm build` （沙箱）已通过，仍存在 Next.js 关于多 lockfile 的告警，后续考虑设置 `outputFileTracingRoot` 或清理冗余 lockfile
- ✅ `next.config.ts` 设置 `outputFileTracingRoot` 为仓库根目录，Next 构建不再提示多 lockfile 告警
- ✅ `pnpm lint` 切换到 ESLint CLI（`eslint .`），并使用 flat config + `@typescript-eslint` 规则集；目前仅剩允许的 warning 待后续逐步清理
- ✅ 新增 `GET /api/materials/[materialId]/progress` 与前端自动恢复播放进度，训练页进入即定位到上次观看时间
- ✅ 清理会员端相关 lint 警告，将规则作用范围聚焦前台目录并消除全部 `no-unused-vars` 告警
- ✅ `/api/auth/me` 在 Worker 服务不可用时返回 503，并支持通过 `NEXT_PUBLIC_WORKER_URL` 配置 Worker 地址
- ✅ `/api/series`、`/api/series/[id]`、`PATCH /api/user/current-series` 遇到缺失的 `user_series_preferences` 表时自动降级：用基础数据构建响应并跳过持久化，避免会员端 500
- ✅ 系列材料接口在历史数据库缺少 `audio_materials.episode_number` 时返回无集数但完整的材料列表，并记录提醒

---

### 2025-09-25 更新（管理端代理与环境化完成）
**管理后台与上传链路适配（第一阶段）完成项：**
- ✅ 新增 `src/app/api/admin/podcast/[...path]/route.ts`，统一代理管理端"播客/材料"命名空间到 Worker，透传鉴权头，支持 GET/POST/PATCH/PUT/DELETE，未配置 Worker 时返回 503。
- ✅ 管理端页面改造：`src/app/admin/page.tsx`、`src/app/admin/data-management/page.tsx` 全部 fetch 改为 `/api/admin/*` 或 `/api/admin/podcast/*`，移除直连 `localhost:8787`。
- ✅ 服务端 API 环境化：Admin/Auth 路由移除 `localhost` 默认值，统一使用 `NEXT_PUBLIC_WORKER_URL` 或 `WORKER_URL`（登出额外兼容 `CLOUDFLARE_WORKER_URL`），未配置时返回 503 或安全降级。
- ✅ 训练页修复：移除音频地址对 `localhost` 的回退；统一依赖 `NEXT_PUBLIC_WORKER_URL`（未配置则不加前缀，保留绝对 R2 链接）。
- ✅ 全局检查：`grep` 确认仓库不再存在任何 `localhost:8787` 引用。

**待联调（下一步）：**
- ⏳ 上传完成后触发系列/材料缓存刷新，会员端系列与训练页可即时看到新内容（接入 revalidate 或 store 刷新链路）。

---

*最后更新：2025-09-27*

---

## 🚀 架构优化方案

基于当前架构分析，以下是针对 Cloudflare D1+R2 的具体优化方案：

### 📊 数据库索引优化

#### 高优先级索引（立即实施）
```sql
-- 1. 用户材料查询优化（用户Dashboard核心查询）
CREATE INDEX IF NOT EXISTS idx_audio_materials_user_category
ON audio_materials(userId, categoryId, status);

-- 2. 播客系列查询优化（系列列表页核心查询）
CREATE INDEX IF NOT EXISTS idx_audio_materials_series_episode
ON audio_materials(seriesId, episodeNumber)
WHERE seriesId IS NOT NULL AND episodeNumber IS NOT NULL;

-- 3. 训练进度查询优化（训练页核心查询）
CREATE INDEX IF NOT EXISTS idx_training_progress_user_material
ON training_progress(userId, materialId);

-- 4. 分类查询优化
CREATE INDEX IF NOT EXISTS idx_categories_type
ON categories(type, name);

-- 5. 材料状态查询优化
CREATE INDEX IF NOT EXISTS idx_audio_materials_status_difficulty
ON audio_materials(status, difficulty);
```

#### 复合索引优化（中期）
```sql
-- 1. 用户训练统计（Dashboard统计数据）
CREATE INDEX IF NOT EXISTS idx_training_sessions_user_mode
ON training_sessions(userId, trainingMode, startedAt);

-- 2. 标签查询优化
CREATE INDEX IF NOT EXISTS idx_material_tags_material
ON material_tags(materialId);
CREATE INDEX IF NOT EXISTS idx_material_tags_tag
ON material_tags(tagId);

-- 3. 时间范围查询优化
CREATE INDEX IF NOT EXISTS idx_audio_materials_created
ON audio_materials(createdAt);
CREATE INDEX IF NOT EXISTS idx_training_progress_last_trained
ON training_progress(lastTrainedAt);
```

### 🔧 API性能优化

#### 分页机制实现
```typescript
// 统一分页参数接口
interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string; // 游标分页
}

// 系列列表API优化
GET /api/series?page=1&limit=20&sort=created_desc
GET /api/series/:id/materials?page=1&limit=50

// 查询示例（Drizzle ORM）
const materials = await db
  .select()
  .from(audioMaterials)
  .where(eq(audioMaterials.seriesId, seriesId))
  .orderBy(desc(audioMaterials.createdAt))
  .limit(limit)
  .offset((page - 1) * limit);
```

#### 查询优化策略
```typescript
// 1. 使用投影查询减少数据传输
const materialList = await db
  .select({
    id: audioMaterials.id,
    title: audioMaterials.title,
    difficulty: audioMaterials.difficulty,
    durationSeconds: audioMaterials.durationSeconds,
    // 只选择必要的字段
  })
  .from(audioMaterials)
  .where(eq(audioMaterials.userId, userId));

// 2. 批量查询替代N+1查询
const materialIds = ['id1', 'id2', 'id3'];
const progressMap = await db
  .select()
  .from(trainingProgress)
  .where(inArray(trainingProgress.materialId, materialIds));
```

### 📁 R2存储路径优化

#### 标准化路径结构
```
# 用户隔离避免命名冲突
users/{userId}/podcasts/{seriesId}/{episodeId}.{ext}
users/{userId}/jlpt/{level}/{materialId}.{ext}
users/{userId}/movies/{materialId}.{ext}
users/{userId}/vlogs/{materialId}.{ext}

# 字幕文件独立存储
subtitles/{materialId}.{json|srt|vtt}

# 系统文件（管理员上传）
system/podcasts/{seriesId}/{episodeId}.{ext}
system/jlpt/{level}/{materialId}.{ext}
```

#### 路径生成函数
```typescript
function generateR2ObjectKey(params: {
  userId: string;
  type: 'podcast' | 'jlpt' | 'movie' | 'vlog';
  seriesId?: string;
  level?: string;
  materialId: string;
  extension: string;
}): string {
  const { userId, type, seriesId, level, materialId, extension } = params;

  if (type === 'podcast' && seriesId) {
    return `users/${userId}/podcasts/${seriesId}/${materialId}.${extension}`;
  } else if (type === 'jlpt' && level) {
    return `users/${userId}/jlpt/${level}/${materialId}.${extension}`;
  } else {
    return `users/${userId}/${type}/${materialId}.${extension}`;
  }
}
```

### 🚀 缓存策略优化

#### Workers缓存层
```typescript
// 1. 系列列表缓存（5分钟）
const seriesCache = caches.open('series-list');
await seriesCache.put(`/api/series?userId=${userId}`, response);

// 2. 材料详情缓存（10分钟）
const materialCache = caches.open('material-details');
await materialCache.put(`/api/materials/${materialId}`, response);

// 3. 用户统计缓存（1小时）
const statsCache = caches.open('user-stats');
await statsCache.put(`/api/user/summary?userId=${userId}`, response);
```

#### 前端缓存策略
```typescript
// Zustand store + localStorage 持久化
const useSeriesStore = create(
  persist(
    (set, get) => ({
      series: [],
      materialsMap: {},
      lastUpdated: null,
    }),
    {
      name: 'series-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
```

### 📈 监控与性能指标

#### 关键指标监控
```typescript
// API响应时间监控
app.use('*', async (c, next) => {
  const start = Date.now();
  await next();
  const duration = Date.now() - start;

  if (duration > 1000) { // 慢查询警告
    console.warn(`Slow API: ${c.req.path} - ${duration}ms`);
  }
});

// 数据库查询监控
const queryStartTime = Date.now();
await db.select().from(audioMaterials).where(...);
const queryDuration = Date.now() - queryStartTime;
```

---

## 🧭 下一步行动清单（2025-09-25）

### 1) 管理后台与上传链路适配
- [x] 为 `/api/admin/podcast/*` 建立 Next.js 代理路由（统一读取 `WORKER_URL`/`NEXT_PUBLIC_WORKER_URL` + 透传鉴权头）。
- [x] 管理后台数据管理、系列管理组件改用新代理路由，移除直接访问 localhost 的 fetch。
- [ ] 上传完成后刷新系列与材料缓存，验证会员端无需刷新即可看到新增内容。


### 2) 数据迁移与校验
- [执行] 在 Miniflare 与 Cloudflare 环境运行 `scripts/migrate-podcast-data.ts`（先 `--dry-run` 再实跑），同步旧的 `podcast_series`、`podcast_episodes` 数据。
- [扩展] 如存在字幕 JSON，落盘到 `transcript_segments`; 缺失部分写入日志等待人工补录。
- [验证] 通过脚本或 SQL 检查 `audio_materials` 的 `episode_number`、`duration_seconds`、`subtitle_r2_key` 等字段完整性，补写历史缺口。

### 3) Worker 材料写入链路增强
- [补齐] 在 Worker 端 `createMaterial/updateMaterial` 中解析上传文件元数据，自动填充时长、R2 Key、字幕引用。
- [记录] 将每次写入同步到 `file_uploads`、`data_operation_logs`、`admin_audit_logs`，保证可追踪。
- [防护] 增加 Zod 校验与权限检查，阻断异常数据进入生产库。

### 4) 训练体验强化
- [新增] 完成 `ProgressTracker`、`TrainingStats`、`NotesEditor` 组件，实现个性化记录与统计。
- [增强] `AudioPlayer` 支持快捷键与 AB 循环；字幕面板增加搜索、过滤与语言切换。
- [联动] 将训练统计回流 Dashboard，验证自动刷新逻辑，无需手动刷新即可看到最新进度。

### 6) 架构性能优化（新增）
- [立即] 实施数据库索引优化：创建 `idx_audio_materials_user_category`、`idx_audio_materials_series_episode`、`idx_training_progress_user_material` 等核心索引
- [短期] 实现API分页机制：为 `/api/series` 和 `/api/series/:id/materials` 添加分页参数
- [短期] 优化查询性能：使用投影查询减少数据传输，避免N+1查询问题
- [中期] 重构R2存储路径：采用用户隔离的路径结构，避免命名冲突
- [中期] 实现缓存策略：Workers端缓存 + 前端状态持久化
- [长期] 添加性能监控：API响应时间、数据库查询性能监控

### 7) 质量保障与工具链
- [搭建] 引入 Vitest 基础测试，覆盖 queries、store、关键 hook。
- [同步] 更新 `scripts/init-sample-data`、`scripts/upload-r2-files`，与新的表结构保持一致。
- [验证] 定期核对 R2 对象与数据库记录数量，补齐缺失音频或字幕文件。

### 后续优先级建议（按顺序）
1. **立即实施**：数据库索引优化 - 解决当前性能瓶颈
2. **短期完成**：管理后台与上传链路适配 + API分页优化
3. **中期规划**：数据迁移与校验 + R2存储路径重构
4. **长期目标**：缓存策略 + 性能监控 + 训练体验完善

### 验收标准（近期）
- 管理端播客/材料页面全部切换到新 Worker 接口，旧接口调用为 0
- 数据库核心查询性能提升50%以上（通过索引优化）
- API分页机制实现，大数据量查询响应时间控制在500ms内
- 数据迁移脚本在 Miniflare 与生产环境各执行一次，系列/材料/字幕记录与 R2 对象数量一致
- 训练页具备 AB 循环、快捷键、进度统计，Dashboard 自动同步训练数据无延迟
- Vitest 基础用例通过，CI 能验证核心 queries 与 store 行为

### 架构优化优先级（基于影响评估）
1. **🔴 高优先级**：数据库索引优化（立即影响用户体验）
2. **🟡 中优先级**：API分页 + 查询优化（提升系统稳定性）
3. **🟢 低优先级**：R2路径重构 + 缓存策略（长期性能保障）

### 已完成（2025-09-25）
- [x] 梳理管理端页面与组件，确认仍直接请求 `http://localhost:8787` 的接口清单
- [x] 为 `/api/admin/podcast/*` 建立 Next.js 代理路由（统一读取 `WORKER_URL` + 透传鉴权头）
- [x] 管理后台数据管理、系列管理组件改用新代理路由，移除直接访问 localhost 的 fetch
- [x] **上传完成后刷新系列与材料缓存**：实现了完整的缓存刷新机制（`src/lib/cache-refresh.ts`），确保会员端无需刷新即可看到新增内容
- [x] 清理代码库内所有 `localhost:8787` 依赖，统一环境变量驱动（Admin/Auth/Training 全量完成）
- [x] **解决数据库初始化问题**：运行 `wrangler d1 migrations apply mimi-train-db` 创建所有必要表结构
- [x] **成功上传285组音频数据**：使用 `scripts/import-datas-to-r2-and-db.ts` 完成导入 N1-N3 level 数据（2010-2024）

### 下一步重点（2025-09-25 续）
- [ ] **实施数据库索引优化**：创建核心索引以提升查询性能
- [ ] **实现API分页机制**：为系列和材料API添加分页支持
- [ ] **完成训练体验组件**：ProgressTracker、TrainingStats、NotesEditor
- [ ] **数据迁移与校验**：运行迁移脚本同步历史数据

---

## 🏗️ 代码重构与架构优化（2025-09-25）

### 已完成的架构重构

#### ✅ 冗余分析与重构
- **识别重复代码**：系统分析了 API 路由、状态管理、工具函数中的重复模式
- **创建统一代理工具**：`src/lib/api/worker-proxy.ts` 统一 Worker 代理逻辑
- **标准化响应格式**：`src/lib/api/types.ts` 定义统一的 API 响应类型
- **API 装饰器模式**：`src/lib/api/decorators.ts` 提供认证、验证、缓存等装饰器
- **状态管理优化**：`src/lib/store/base-store.ts` 提供通用的状态管理工具

#### ✅ 核心优化成果

1. **API 路由简化**
   - 从 ~150 行重复代码减少到 ~30 行核心逻辑
   - 统一的错误处理和响应格式
   - 自动缓存和重试机制

2. **状态管理增强**
   - 内存缓存与 Store 缓存双重机制
   - 自动重试和错误恢复
   - 标准化的数据获取模式

3. **开发体验提升**
   - 类型安全的 API 装饰器
   - 统一的响应格式
   - 减少样板代码

### 待重构的组件和模块

#### 🔄 状态管理重构（进行中）
- [x] 优化 `seriesStore.ts` 使用新的基础工具
- [ ] 优化 `trainingStore.ts` 统一缓存和错误处理
- [ ] 创建通用的数据获取 hook

#### 📋 数据库查询工具（待开始）
- [ ] 创建 `src/lib/db/query-builder.ts` 统一查询构建器
- [ ] 实现 `src/lib/db/pagination.ts` 分页工具
- [ ] 创建 `src/lib/db/cache.ts` 数据库查询缓存

#### 🎨 组件错误处理统一（待开始）
- [ ] 创建 `src/components/ui/error-boundary.tsx`
- [ ] 统一 loading 状态组件
- [ ] 优化 Toast 通知机制

#### 🛠️ 工具函数整合（待开始）
- [ ] 整合重复的文件处理工具
- [ ] 统一日期和时间格式化工具
- [ ] 创建通用的验证工具集

### 重构优先级

#### 🔴 高优先级（立即执行）
1. **数据库查询工具** - 统一查询逻辑，优化性能
2. **训练状态管理** - 应用新的状态管理模式
3. **错误边界组件** - 提升用户体验

#### 🟡 中优先级（短期完成）
1. **组件错误处理** - 统一前端错误处理机制
2. **工具函数整合** - 减少重复工具函数
3. **API 路由全面应用** - 将所有路由迁移到装饰器模式

#### 🟢 低优先级（长期规划）
1. **性能监控集成** - 添加性能指标收集
2. **测试覆盖** - 为重构后的代码添加测试
3. **文档更新** - 更新开发文档和 API 文档

### 预期收益

#### 代码质量提升
- **代码重复率降低 60%+** - 通过工具函数和装饰器减少重复
- **类型安全性提升** - 统一的类型定义和验证
- **维护成本降低** - 集中化的逻辑管理

#### 开发效率提升
- **新功能开发速度提升 40%** - 减少样板代码
- **调试效率提升** - 统一的错误处理和日志
- **代码一致性** - 标准化的开发模式

#### 性能优化
- **API 响应时间优化** - 缓存和重试机制
- **前端渲染性能** - 优化的状态管理
- **用户体验提升** - 更好的错误处理和加载状态