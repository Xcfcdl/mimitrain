# 前端界面设计（基于 shadcn/ui）

本文档描述 Mimi-Train (耳トレ) 的前端界面信息架构、组件选型与实现建议。基于 Next.js（App Router）+ Tailwind CSS + shadcn/ui（Radix primitives）。

## 设计目标
- 学习效率优先：快速导入、便捷播放与训练操作，最少的点击路径。
- 一致的设计系统：颜色、间距、字体与交互状态统一，便于扩展。
- 可访问性与响应式：键盘可操作、屏幕阅读器友好，移动端良好适配。

## 依赖与基础
- 组件库：shadcn/ui（Radix + Tailwind）。
- 图标：`lucide-react`。
- 工具：`class-variance-authority`、`clsx`、`tailwind-merge`。
- 已有样式：`src/app/globals.css` 中定义了主题 tokens（CSS variables）。

安装组件（按需）：
- 初始化（如未安装）：`pnpm dlx shadcn@latest init`
- 添加组件示例：
  - `pnpm dlx shadcn@latest add button input label textarea select card avatar dropdown-menu sheet dialog tabs scroll-area progress table tooltip breadcrumb badge separator toggle-switch slider textarea resizable`（按页面需要选择）

备注：目录建议放在 `src/components/ui/*`（与 shadcn/ui 默认保持一致）。

## 主题与样式约定
- 颜色/半径等语义变量已在 `globals.css` 定义，Tailwind 使用 `hsl(var(--...))` 读取。
- 间距单位：基于 Tailwind 约定（`2, 4, 6, 8, 12, 16, 24, 32` 等）。
- 字体：使用 `--font-geist-sans` 与 `--font-geist-mono`。
- 暗色模式：遵循 `prefers-color-scheme`，后续可接入 `next-themes` 做显式切换。

## 信息架构与页面-组件映射

### Landing `/`
- Hero：标题、副标题、CTA（`<Button>`）。
- Features：3–6 个卡片（`<Card>` + 图标）。
- How it works：步骤时间线（`<Separator>` + 列表）。
- Footer：链接与版权信息。

组件：`Button`, `Card`, `Separator`, `Badge`, `Tooltip`。

### 登录/注册 `/login`
- Tabs 切换（登录 | 超级管理员首次注册）。
- 表单：`Label` + `Input` + `Button`，错误提示与提交状态。
- 成功后跳转到材料列表页。

组件：`Tabs`, `Card`, `Label`, `Input`, `Button`, `Alert`（可用 `Callout` via `Card`）。

### 材料列表 `/materials`
- 顶部：搜索框、导入按钮（`Dialog`/`Sheet`）。
- 列表：`Table`/`Card` 样式展示音频封面、标题、时长、进度、最后训练时间。
- 行操作：开始训练、编辑、删除（`DropdownMenu` + `Button`）。
- 导入弹窗：表单（标题、简介、上传文件或外链、字幕文本），提交后创建记录。

组件：`Input`, `Button`, `Dialog`/`Sheet`, `Table`, `DropdownMenu`, `Progress`, `Textarea`。

### 训练页 `/training/:id`
布局（建议三列可伸缩）：
- 左：材料信息与笔记（`ResizablePanel` + `Card` + `Textarea`）。
- 中：播放器与字幕区。
  - 播放器控件：播放/暂停、进度、音量、倍率、AB 循环（`Slider`, `Button`, `Toggle`）。
  - 字幕：滚动区域（`ScrollArea`），当前句高亮，点击定位。
- 右：听写模式（可切换显示），输入区与对比结果。

组件：`Card`, `Button`, `Slider`, `Toggle`, `ScrollArea`, `Tabs`, `Badge`, `Separator`, `Dialog`（AB 点设定可选）。

交互要点：
- 进度保存：节流/定时 PUT 同步，页面卸载前最后一次同步。
- 快捷键：空格播放/暂停，`[`/`]` 跳句，`A`/`B` 设置循环点，`Esc` 退出循环。
- 字幕同步：根据时间戳定位，支持点击跳转。

### 账户页 `/account`
- 个人信息：邮箱、修改密码。
- 学习统计：累计时长、完成材料数（`Card` + `Progress`/`Badge`）。
- 超级管理员：用户列表、激活码生成与状态表（`Table` + `Button` + `Input`）。

## 布局与导航
- AppShell：`Sidebar`（桌面端固定，移动端 `Sheet` 抽屉）+ 顶部 `Header`。
- Header：面包屑（`Breadcrumb`）、搜索入口、用户头像菜单（`DropdownMenu` + `Avatar`）。
- 路由入口文件：`src/app/(app)/layout.tsx`（可引入 AppShell），公共样式 `globals.css`。

建议目录：
```
src/
  components/
    app-shell/
      AppSidebar.tsx
      AppHeader.tsx
    player/
      Player.tsx
      AbLoopControls.tsx
    materials/
      MaterialCard.tsx
    forms/
      UploadDialog.tsx
  lib/
    utils.ts
    hooks/
      use-ab-loop.ts
      use-audio.ts
```

## 关键组件说明
- Player：基于 `<audio>` 或 WebAudio，自定义控件；倍速与 AB 循环逻辑放入 hooks。
- UploadDialog：分步上传；R2 直传完成后回填 `r2_object_key` 提交元数据。
- Subtitles：虚拟列表（长文本时）+ 当前句高亮；解析 `.lrc/.srt`。
- Notes：自动保存（debounce）。

## 可访问性与国际化
- 使用 Radix primitives 组件保持无障碍特性；保证焦点环、ARIA 属性完整。
- 文案放置在可替换的词条文件，后续可引入 i18n（如 `next-intl`）。

## 响应式与性能
- 移动端优先，断点从字幕区和控制区开始折叠。
- 懒加载非首要区块（如导入弹窗组件）。
- 列表采用分页或无限滚动，避免一次性渲染。

## 实施清单（建议顺序）
1. 搭建 AppShell（Sidebar + Header）与基础路由。
2. 登录/注册表单与状态管理，打通后端登录接口。
3. 材料列表页：表格 + 导入弹窗，直传 R2 流程。
4. 训练页：播放器、字幕解析与同步、AB 循环、笔记保存。
5. 账户页与管理员面板（用户、激活码）。
6. 打磨细节：快捷键、动画、空状态、错误态与加载态。

## 组件添加清单（shadcn/ui）
- 表单：`label`, `input`, `textarea`, `select`
- 交互：`button`, `dropdown-menu`, `dialog`, `tabs`, `sheet`, `tooltip`, `toggle`, `slider`
- 展示：`card`, `badge`, `separator`, `table`, `progress`, `scroll-area`, `breadcrumb`
- 布局：`resizable`

> 提示：根据页面推进逐步添加，避免一次性引入过多组件。

