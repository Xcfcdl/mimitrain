
### **项目名称（建议）**

  * **Mimi-Train (耳トレ)****

### **1. 核心概念与技术栈确认**

  * **核心目标**: 为日语学习者提供一个可以“自带材料”进行精听、跟读、听写训练的在线工具。
  * **技术栈**:
      * **前端**: 建议使用现代前端框架，如 **Next.js (React)** **。它们对服务端渲染和静态站点生成有良好支持，有利于 SEO 和首屏加载速度。
      * **后端/中间件**: **Cloudflare Workers**。无服务器架构，全球分布式，能以极低的延迟处理用户请求，与 R2 和 D1 天然集成。
      * **对象存储**: **Cloudflare R2**。用于存储用户上传的音频文件、封面图、字幕文件（如 `.lrc`, `.srt`）等静态资源。成本极具优势。
      * **数据库**: **Cloudflare D1** 。用于存储用户信息、激活码、音频材料元数据、训练历史和进度等结构化数据。
      * **身份验证**: 使用 **JWT (JSON Web Tokens)** 进行会话管理。Worker 可以生成和验证 Token。

### **2. 数据库设计 (Cloudflare D1 Schema)**

我们需要几张核心的表来支撑整个应用。

**a. `users` 表 - 存储用户信息**

```sql
CREATE TABLE users (
    id TEXT PRIMARY KEY,               -- UUID or CUID, not auto-incrementing
    email TEXT NOT NULL UNIQUE,          -- 登录邮箱
    password_hash TEXT NOT NULL,         -- 哈希后的密码
    role TEXT NOT NULL DEFAULT 'member', -- 角色: 'member' 或 'super_admin'
    is_active BOOLEAN NOT NULL DEFAULT 0,-- 账号是否激活
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**b. `activation_codes` 表 - 存储激活码**

```sql
CREATE TABLE activation_codes (
    code TEXT PRIMARY KEY,              -- 激活码本身 (e.g., ABC-123-XYZ)
    is_used BOOLEAN NOT NULL DEFAULT 0, -- 是否已被使用
    used_by_user_id TEXT,               -- 使用该码的用户ID (关联 users.id)
    used_at TIMESTAMP,                  -- 使用时间
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**c. `audio_materials` 表 - 存储用户导入的听力材料元数据**

```sql
CREATE TABLE audio_materials (
    id TEXT PRIMARY KEY,               -- 材料的唯一ID
    user_id TEXT NOT NULL,             -- 所属用户ID (关联 users.id)
    title TEXT NOT NULL,               -- 材料标题
    description TEXT,                  -- 简介
    r2_object_key TEXT NOT NULL,       -- 在 R2 储存桶中的文件路径/Key
    duration_seconds INTEGER,          -- 音频总时长（秒）
    transcript TEXT,                   -- 完整的字幕/文本内容 (可选)
    status TEXT DEFAULT 'processing',  -- 状态: 'processing', 'ready', 'error'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**d. `training_progress` 表 - 存储用户的训练进度**

```sql
CREATE TABLE training_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- 自增ID
    user_id TEXT NOT NULL,                -- 用户ID
    material_id TEXT NOT NULL,            -- 材料ID
    last_played_position_seconds INTEGER DEFAULT 0, -- 上次播放到的位置
    completed_loops INTEGER DEFAULT 0,    -- 完成的循环次数
    notes TEXT,                           -- 用户笔记
    last_trained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (material_id) REFERENCES audio_materials(id)
);
```

### **3. 页面结构和路由详细设计**

#### **/ (Landing Page)**

  * **目的**: 吸引新用户，介绍产品核心价值。
  * **UI组件**:
      * 引人注目的 Hero Section (大标题、副标题、核心卖点)。
      * 功能介绍 (如：自定义材料导入、AB句循环、变速播放、在线听写)。
      * "How it works" (工作流程图或步骤说明)。
      * 定价信息 (即使初期免费，也要说明)。
      * 用户评价 (初期可以留空)。
      * 明确的 "注册/登录" (Call-to-Action) 按钮，跳转到 `/login`。

#### **/login (登录/注册页面)**

您的逻辑非常清晰，这里将其转化为具体实现步骤。

  * **后端API**: 需要一个 `/api/auth/status` 端点来检查系统是否有用户。
  * **页面流程**:
    1.  **初始化**: 页面加载时请求 `/api/auth/status`。
          * **返回 `has_users: false`**: 显示 "超级管理员注册" 表单（仅包含邮箱、密码、确认密码字段）。提交后，在后端创建用户并设置其 `role` 为 `super_admin`。
          * **返回 `has_users: true`**: 显示您设计的标准登录表单。
  * **登录表单提交逻辑 (POST /api/auth/login)**:
      * **后端**:
        1.  根据 `email` 查询 `users` 表。
        2.  如果用户不存在，返回错误。
        3.  如果存在，比较 `password_hash`。密码错误，返回错误。
        4.  密码正确，检查 `is_active` 字段。
              * `is_active: true` → 登录成功。生成 JWT，返回给前端。
              * `is_active: false` → 如果请求中**带有 `activation_code`**：
                a.  验证激活码是否存在于 `activation_codes` 表且 `is_used: false`。
                b.  激活码有效：更新 `users` 表 `is_active = 1`，更新 `activation_codes` 表 `is_used = 1`，`used_by_user_id = user.id`。登录成功，生成 JWT。
                c.  激活码无效/已使用：返回 "激活码无效" 错误。
              * `is_active: false` → 如果请求中**没有 `activation_code`**：返回 "账号未激活，请输入激活码" 错误。
  * **激活码注册 (新用户)**
      * 这个流程可以合并到登录流程中，也可以单独做一个注册流程。合并更简洁：当用户输入的邮箱不存在，但提供了有效的激活码时，直接创建新用户。
      * **API (POST /api/auth/register)**:
        1.  接收 `email`, `password`, `activation_code`。
        2.  验证 `email` 是否已存在。
        3.  验证 `activation_code` 是否有效且未使用。
        4.  两者都通过后，创建新用户 (`is_active = 1`, `role = 'member'`)，并将激活码标记为已用。
        5.  登录成功，生成 JWT。

#### **/list (听力材料列表页)**

  * **目的**: 展示用户所有已导入的听力材料，并管理它们。
  * **UI组件**:
      * 一个醒目的 "导入新材料" 按钮。
      * 材料列表 (卡片或表格形式)，每项显示：
          * 标题 (`title`)
          * 时长 (`duration_seconds`)
          * 进度条 (基于 `last_played_position_seconds`)
          * 最后训练时间 (`last_trained_at`)
      * 操作按钮：开始训练、编辑信息、删除。
  * **核心功能**:
    1.  **数据加载**: 页面加载时，请求 `GET /api/materials` 获取该用户的所有材料列表。
    2.  **导入**: 点击 "导入" 按钮后，弹出一个模态框。
          * **上传方式**: 支持文件拖拽上传 (mp3, wav, m4a等) 和 URL 导入 (如 YouTube 链接，这需要后端处理)。
          * **表单**: 填写标题、简介、上传音频文件、粘贴字幕文本（可选）。
          * **上传逻辑**: 前端通过 Cloudflare 的 Direct Creator Uploads 直接将文件上传到 R2，完成后将 `r2_object_key` 和其他元数据提交给后端的 `POST /api/materials`。
    3.  **删除**: 点击删除，调用 `DELETE /api/materials/:id`。后端需要删除 D1 中的记录，并删除 R2 中对应的音频文件。

#### **/training/:id (主功能 - 训练页)**

  * **目的**: 这是应用的核心。用户在此页面进行听力训练。
  * **URL**: 使用动态路由，`:id` 是 `audio_materials` 的 ID。
  * **UI组件**:
      * **音频播放器**:
          * 基本控制：播放/暂停、进度条、音量。
          * 高级控制：**变速播放** (0.75x, 1x, 1.25x, 1.5x)、**AB句循环** (设置A点和B点进行反复播放)。
      * **字幕/文本区**:
          * 显示与音频同步高亮的字幕（如果用户提供了带时间戳的字幕）。
          * 如果只有纯文本，则显示全文。
          * 点击句子可以跳转到对应的音频位置。
      * **听写区 (可选模式)**:
          * 一个文本输入框，用户可以边听边打字。
          * 提供 "核对答案" 功能，与原文进行对比。
      * **笔记区**: 用户可以随时记录生词或笔记。
  * **核心功能**:
    1.  **数据加载**: 进入页面时，请求 `GET /api/materials/:id` 获取音频文件的 R2 URL、元数据和训练进度 `training_progress`。
    2.  **进度同步**:
          * 播放器位置变化时，定期 (如每10秒) 或在页面关闭/切换前，调用 `PUT /api/progress/:material_id`，将 `last_played_position_seconds` 等数据保存到 `training_progress` 表。
          * 这确保了用户下次进入时可以从上次的位置继续。

#### **/account (用户管理页面)**

  * **目的**: 用户管理个人信息和设置。
  * **UI组件**:
      * **个人资料**:
          * 显示邮箱。
          * 提供 "修改密码" 功能。
      * **统计数据**:
          * 总学习时长。
          * 已完成的材料数量。
      * **超级管理员面板 (仅 `role === 'super_admin'` 可见)**:
          * 用户列表 (查看所有用户)。
          * **激活码生成器**: 输入需要生成的数量，点击按钮即可调用 `POST /api/admin/generate-codes` 在后端批量生成激活码。
          * 激活码列表 (查看所有激活码及其使用状态)。

-----

### **4. 总结与建议**

这个设计方案为您提供了一个从数据库到前端的完整蓝图。

**下一步行动建议**:

1.  **MVP (最小可行产品) 定义**:

      * 首先实现核心流程：**超级管理员注册 -\> 手动在D1后台添加一个激活码 -\> 普通用户使用激活码注册/登录 -\> 上传一个音频文件 -\> 在训练页能播放这个音频并记录播放进度**。
      * 先不要做复杂功能，如 YouTube 导入、变速播放、AB循环等，这些可以在后续迭代中添加。

2.  **环境搭建**:

      * 使用 `wrangler` CLI 工具初始化一个 Cloudflare Workers 项目。
      * 在 Cloudflare Dashboard 创建 R2 储存桶和 D1 数据库。
      * 选择一个前端框架开始构建 UI。

3.  **前后端分离**:

      * 明确定义好 API 接口，前端和后端可以并行开发。前端甚至可以使用 Mock API 进行开发，直到后端接口完成。
