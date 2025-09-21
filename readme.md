# Mimi-Train (耳トレ)

一个面向日语学习者的「自带材料」精听/跟读/听写训练平台。

- 前端：Next.js (App Router) + Tailwind CSS
- 后端：Cloudflare Workers（Hono + Zod）
- 存储：R2（音频/字幕等对象）
- 数据库：D1（Drizzle ORM）
- 身份：JWT（Worker 签发/校验）

---

## 快速开始

先决条件
- Node.js 18+、pnpm
- Cloudflare 账号，已创建 D1 与 R2 资源

安装与开发
- 安装依赖：`pnpm i`
- 配置 `wrangler.toml`：
  - `[[d1_databases]]` 的 `database_id`
  - `[[r2_buckets]]` 的 `bucket_name`
  - `JWT_SECRET` 等运行变量
- 启动本地 Worker：`pnpm dev`

构建与部署
- Dry-run（校验打包）：`pnpm build`
- 正式部署：`pnpm deploy`

数据库（Drizzle）
- 生成迁移：`pnpm db:generate`
- 应用迁移：`pnpm db:migrate`
- 打开 Studio：`pnpm db:studio`
- 推送 schema（可选）：`pnpm db:push`

---

## 项目结构

- `src/app`：Next.js App Router（`layout.tsx`、`page.tsx`）
- `src/index.ts`：Cloudflare Worker 入口（如需新增）
- `migrations/`：Drizzle 生成的迁移
- `public/`：静态资源
- 配置：`wrangler.toml`、`eslint.config.mjs`、`tsconfig.json`、`next.config.ts`

详细规范见 `AGENTS.md`。

---

## 架构概览

- 前端：`src/app` 负责页面与交互，样式变量定义于 `src/app/globals.css`
- API：Hono + Zod（输入校验）运行在 Cloudflare Workers
- 数据：D1 关系型（Drizzle ORM 管理 schema 与迁移）；R2 对象存储音频/字幕
- 身份：JWT（设置签发、校验与角色权限）

---

## 页面与核心能力

- `/` 着陆页：价值点、功能介绍、CTA
- `/login` 登录/注册：
  - 首用户时显示“超级管理员注册”（依据 `GET /api/auth/status` 的 `has_users`）
  - 常规登录：`POST /api/auth/login` → 返回 JWT
- `/materials` 材料列表：搜索、导入（R2 直传）、编辑、删除，展示进度
- `/training/:id` 训练页：播放器（倍速、AB 循环）、字幕同步、听写、笔记、自动保存进度
- `/account` 账户页：资料与密码修改；超级管理员管理用户与激活码

---

## 数据库表（概要）

- `users`：用户账号、角色（`member`/`super_admin`）、激活状态
- `activation_codes`：激活码、使用者与时间
- `audio_materials`：材料标题、描述、`r2_object_key`、时长、状态
- `training_progress`：播放位置、循环次数、笔记、最近训练时间

> 具体字段以 Drizzle 迁移为准（生成于 `migrations/`）。

---

## 前端 UI（shadcn/ui）

- 设计规范、组件映射与实现建议见 `docs/ui-shadcn.md`
- 常用组件：`button`, `input`, `label`, `dialog`, `tabs`, `table`, `progress`, `dropdown-menu`, `sheet`, `slider`, `toggle`, `card`, `scroll-area`, `breadcrumb`, `resizable`
- 图标：`lucide-react`
- 主题：沿用 `globals.css` 中 CSS 变量，必要时接入 `next-themes`

---

## 安全与配置

- 切勿提交密钥：通过 Wrangler 环境变量或 Dashboard 配置（`JWT_SECRET` 等）
- 确认 `[[d1_databases]]` 与 `[[r2_buckets]]` 绑定与实际资源一致
- 使用 Zod 做输入校验；对敏感路由做角色与权限检查

---

## 开发里程碑（建议）

MVP 流程
- 超管首次注册 → 添加激活码 → 普通用户激活登录 → 上传音频 → 训练页播放并记录进度

迭代增强
- YouTube 导入、字幕时间轴编辑、快捷键完善、统计面板、E2E 测试（Playwright）

---

## 贡献指南

- 提交格式：Conventional Commits（`feat:`, `fix:`, `docs:` 等）
- PR 需包含：变更摘要、关联 Issue、UI 截图/日志；如修改了迁移，请附上线/回滚步骤

---

## 许可

本项目尚未声明开源协议。如需开放请在根目录添加 `LICENSE` 并更新本文档。
