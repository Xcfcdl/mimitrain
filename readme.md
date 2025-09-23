# Mimi-Train (耳トレ) - 开发路线图

一个面向日语学习者的「自带材料」精听/跟读/听写训练平台。

- 前端：Next.js (App Router) + Tailwind CSS
- 后端：Cloudflare Workers（Hono + Zod）
- 存储：R2（音频/字幕等对象）
- 数据库：D1（Drizzle ORM）
- 身份：JWT（Worker 签发/校验）

---

## 🚀 当前开发状态

### ✅ 已完成功能
- **用户认证系统**：JWT认证、超级管理员、激活码系统
- **管理后台**：数据管理页面、用户管理、文件处理
- **播客批量上传**：完整的批量上传脚本，支持192个播客文件
- **数据库架构**：播客系列和集数表结构
- **文件存储**：R2存储桶配置

### 🔄 正在开发
- **训练系统核心功能**：音频播放器、字幕显示、进度追踪
- **用户界面**：Dashboard、系列管理、训练页面

### 📋 待开发功能
- **高级播放功能**：AB循环、倍速播放、快捷键
- **数据分析**：训练统计、学习报告
- **移动端优化**：响应式设计、离线支持

---

## 📊 开发里程碑

### Phase 1: MVP核心功能（Week 1-4）
- [ ] 完成训练相关数据库表结构
- [ ] 开发Dashboard页面框架
- [ ] 实现系列管理功能
- [ ] 开发核心音频播放器
- [ ] 实现字幕解析和显示
- [ ] 基础进度保存功能

### Phase 2: 增强功能（Week 5-8）
- [ ] 添加训练数据统计
- [ ] 实现笔记系统
- [ ] 难度打分功能
- [ ] AB循环和倍速播放
- [ ] 用户界面优化

### Phase 3: 高级功能（Week 9-12）
- [ ] 详细数据分析面板
- [ ] 移动端优化
- [ ] 离线模式支持
- [ ] 性能优化
- [ ] 用户反馈系统

---

## 🏗️ 项目架构

### 技术栈
- **前端**：Next.js 14+ (App Router) + TypeScript
- **样式**：Tailwind CSS + shadcn/ui组件库
- **状态管理**：Zustand (轻量级状态管理)
- **后端**：Cloudflare Workers + Hono框架
- **数据校验**：Zod schema验证
- **数据库**：Cloudflare D1 + Drizzle ORM
- **文件存储**：Cloudflare R2
- **认证**：JWT + 自定义中间件

### 核心模块
```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/            # 认证相关页面
│   ├── admin/             # 管理后台
│   ├── dashboard/        # 用户Dashboard
│   ├── training/         # 训练页面
│   └── api/              # API路由
├── components/            # 可复用组件
├── lib/                  # 工具函数和配置
├── store/                # Zustand状态管理
└── types/                # TypeScript类型定义
```

---

## 🎯 页面与核心功能

- `/` **着陆页**：价值点、功能介绍、CTA
- `/login` **登录/注册**：
  - 首用户时显示"超级管理员注册"（依据 `GET /api/auth/status` 的 `has_users`）
  - 常规登录：`POST /api/auth/login` → 返回 JWT
- `/dashboard` **用户Dashboard**：训练概况、继续学习、系列管理入口
- `/series` **系列管理**：播客系列列表、切换当前系列、查看详情
- `/training/:id` **训练页**：播放器（倍速、AB循环）、字幕同步、听写、笔记、自动保存进度
- `/account` **账户页**：资料与密码修改；超级管理员管理用户与激活码
- `/admin/*` **管理后台**：数据管理、用户管理、系统设置

---

## 🗃️ 数据库表结构

### 核心业务表
- `users`：用户账号、角色（`member`/`super_admin`）、激活状态
- `activation_codes`：激活码、使用者与时间
- `audio_materials`：**统一音频材料表**（包含播客、JLPT材料、电影片段等所有音频内容）
- `categories`：材料分类（JLPT等级、播客系列、主题分类）
- `tags`：标签系统
- `material_tags`：材料标签关联
- `training_progress`：用户训练进度（播放位置、循环次数、笔记、难度评分）
- `training_sessions`：训练会话记录（训练模式、时长、完成率）
- `transcript_segments`：字幕分段数据

### 统一材料架构说明
项目已从分离的播客表结构迁移到统一的 `audio_materials` 表：
- **播客系列**：存储为 `categories` 表中 `type='podcast'` 的记录
- **播客集数**：存储在 `audio_materials` 表中，通过 `seriesId` 关联到系列分类
- **其他材料**：JLPT材料、电影片段等直接使用 `categoryId` 分类
- **标签系统**：通过 `material_tags` 表实现多对多标签关联

### 表关系说明
- 一个播客系列（作为 `category`）包含多个播客集数（`audio_materials` 记录）
- 一个 `user` 可以有多个 `training_progress` 记录
- 每个 `training_progress` 对应一个 `audio_materials` 记录
- `training_sessions` 记录用户完整的训练会话
- 所有音频文件通过 `r2ObjectKey` 和 `subtitleR2Key` 引用 R2 存储

> 具体字段以 Drizzle 迁移为准（生成于 `migrations/`）。

---

## 🎨 前端UI系统

### UI组件库
- **设计系统**：shadcn/ui + Tailwind CSS
- **常用组件**：`button`, `input`, `label`, `dialog`, `tabs`, `table`, `progress`, `dropdown-menu`, `sheet`, `slider`, `toggle`, `card`, `scroll-area`, `breadcrumb`, `resizable`
- **图标库**：`lucide-react`
- **主题**：沿用 `globals.css` 中 CSS 变量，必要时接入 `next-themes`

### 状态管理
```typescript
// Zustand store示例
interface TrainingStore {
  currentSeries: PodcastSeries | null
  currentMaterial: AudioMaterial | null
  playingPosition: number
  isPlaying: boolean
  trainingStats: TrainingSummary
}
```

### 自定义组件
- `AudioPlayer`：音频播放器（支持倍速、AB循环）
- `SubtitlePanel`：字幕显示和交互
- `SeriesCard`：系列卡片组件
- `ProgressTracker`：进度追踪组件
- `NotesEditor`：笔记编辑器

---

## 🔧 开发工具与脚本

### 批量上传工具
- `scripts/batch-upload.js`：主要的批量上传脚本
- `scripts/simple-upload.js`：简化版本（测试用）
- `scripts/safe-upload.js`：安全版本（参数化查询）
- `scripts/README.md`：详细使用说明

### 数据库操作
```bash
# 生成迁移
pnpm db:generate

# 应用迁移
pnpm db:migrate

# 打开数据库管理界面
pnpm db:studio

# 推送schema变更
pnpm db:push
```

### 播客文件处理
```bash
# 批量上传播客文件
node scripts/batch-upload.js "/path/to/files" "系列名称"

# 测试文件扫描
npm run batch-upload "/path/to/files" "系列名称"
```

---

## 🔒 安全与配置

### 安全最佳实践
- **密钥管理**：通过 Wrangler 环境变量或 Dashboard 配置（`JWT_SECRET` 等）
- **输入验证**：使用 Zod 做输入校验；对敏感路由做角色与权限检查
- **SQL注入防护**：使用参数化查询，避免字符串拼接
- **文件上传安全**：验证文件类型、大小限制、病毒扫描

### 配置检查清单
- [ ] 确认 `[[d1_databases]]` 与实际 D1 资源一致
- [ ] 确认 `[[r2_buckets]]` 与 R2 存储桶绑定正确
- [ ] 配置 `JWT_SECRET` 等运行变量
- [ ] 设置适当的 CORS 策略
- [ ] 配置日志级别和错误监控

---

## 📝 开发规范

### 代码规范
- **提交格式**：Conventional Commits（`feat:`, `fix:`, `docs:` 等）
- **TypeScript**：严格模式，优先使用类型安全
- **组件开发**：函数式组件 + Hooks，避免class组件
- **样式**：Tailwind CSS类名，避免自定义CSS

### Git工作流
```bash
# 功能开发
git checkout -b feature/feature-name

# 提交规范
git commit -m "feat: add audio player component"
git commit -m "fix: resolve subtitle sync issue"
git commit -m "docs: update API documentation"

# PR要求
# 包含：变更摘要、关联Issue、UI截图/日志
# 如修改了迁移，请附上线/回滚步骤
```

---

## 🤝 贡献指南

### 贡献流程
1. **Fork** 项目到个人账号
2. **Clone** 到本地并配置开发环境
3. **创建** 功能分支：`git checkout -b feature/your-feature`
4. **开发** 并提交代码（遵循Conventional Commits）
5. **测试** 确保功能正常工作
6. **提交** PR 并描述变更内容

### PR模板
```markdown
## 变更概述
- 功能描述
- 技术实现
- 测试情况

## 关联Issue
Closes #123

## 检查清单
- [ ] 代码符合项目规范
- [ ] 添加了必要的测试
- [ ] 更新了相关文档
- [ ] 本地测试通过
```

---

## 🚀 快速开始

### 先决条件
- Node.js 18+、pnpm
- Cloudflare 账号，已创建 D1 与 R2 资源

### 安装与开发
- 安装依赖：`pnpm i`
- 配置 `wrangler.toml`：
  - `[[d1_databases]]` 的 `database_id`
  - `[[r2_buckets]]` 的 `bucket_name`
  - `JWT_SECRET` 等运行变量
- 启动本地 Worker：`pnpm dev`

### 构建与部署
- Dry-run（校验打包）：`pnpm build`
- 正式部署：`pnpm deploy`

---

## 📄 许可

本项目尚未声明开源协议。如需开放请在根目录添加 `LICENSE` 并更新本文档。