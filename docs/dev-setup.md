# 开发环境与缓存刷新指南

本项目原始设计使用 Cloudflare D1。为在本地保持一致，我们让 Next 在开发模式下直接打开 wrangler 生成的 D1 SQLite 文件。并在“上传完成后”同时触发服务端 revalidatePath 和客户端 store 失效以确保会员端立即看到新内容。

## 一、本地 D1 初始化与连接

1) 运行 D1 迁移（wrangler）
- 使用项目中的迁移命令初始化本地 D1 数据库结构：
  pnpm run db:migrate
  或直接：
  wrangler d1 migrations apply mimi-train-db

2) 找到本地 D1 的 SQLite 文件
- wrangler 会在 .wrangler/state/v3/d1 路径下生成 SQLite 文件
- 可用：
  find .wrangler -type f -name "*.sqlite" -maxdepth 4

3) 指向 DEV_DB_PATH
- 在 .env.development 设置：
  NODE_ENV=development
  DEV_DB_PATH=.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<your-db-id>.sqlite

4) 启动开发服务
- 端口通常为 3001：
  pnpm dev
  或 npm run dev

5) 验证 API（需携带用户头）
- 系列列表：
  curl -H "x-user-id: demo-user-id" http://localhost:3001/api/series
- 当前系列：
  curl -H "x-user-id: demo-user-id" http://localhost:3001/api/user/current-series

若 500，优先检查：
- DEV_DB_PATH 路径是否存在
- better-sqlite3 本机绑定是否可加载（见下文“故障排查”）

## 二、上传后的端到端刷新机制

为保证“上传完成后会员端无需手动刷新即可看到新增内容”，本项目采用两段式刷新：

1) 服务端缓存刷新（Next App Router）
- 管理端上传 API 在成功后调用 revalidatePath
- 默认刷新路径为 /series；可通过环境变量配置多路径：
  REVALIDATE_PATHS="/series,/series/[seriesId]"

响应中新增字段：
- refreshedPaths：本次刷新涉及的所有路径数组
这不破坏现有 JSON 契约，前端可忽略或用于调试。

2) 客户端数据刷新（seriesStore）
- 系列与训练页面为客户端组件，数据通过 useSeriesStore 拉取并有 materialsMap 缓存
- 已新增方法：
  - invalidateAllMaterials()：清空所有系列材料缓存
  - invalidateSeriesMaterials(seriesId)：清空指定系列材料缓存
  - refreshSeriesMaterials(seriesId)：失效后立即重新拉取并写回缓存
- 管理端上传页面在上传成功回调中调用 invalidateAllMaterials()，促使会员端页面后续访问重新拉取最新数据
- 如上传响应中包含具体 seriesId，推荐在回调中调用 refreshSeriesMaterials(seriesId) 进行更精准的刷新

## 三、常见问题与故障排查（macOS ARM, Node 18/20）

问题：better-sqlite3 的本机绑定缺失，报错 “Could not locate the bindings file”
- 原因：native 模块未生成或与当前 Node ABI 不匹配（Node 20 = ABI 115，Node 18 = ABI 108）

排查步骤：
1) 确认已安装 Xcode Command Line Tools
   xcode-select -p
   若未安装：xcode-select --install

2) 清理残留构建目录后重建
   rm -rf node_modules/.pnpm/better-sqlite3@12.3.0/node_modules/better-sqlite3/build/node_gyp_bins
   或彻底清理：
   rm -rf node_modules/.pnpm/better-sqlite3@12.3.0

3) 强制从源码重建
   - 使用 pnpm：
     env npm_config_build_from_source=true pnpm rebuild better-sqlite3
   - 使用 npm（兼容性更好）：
     npm install better-sqlite3@12.3.0 --build-from-source --no-audit --no-fund

4) 如仍失败，尝试切换 Node 版本
   - 切到 Node 18（预编译更稳定）：
     . ~/.nvm/nvm.sh; nvm install 18; nvm use 18
     然后再执行第 3 步的重建
   - 切回 Node 20 时，确保绑定位于：
     node_modules/.pnpm/better-sqlite3@12.3.0/node_modules/better-sqlite3/lib/binding/node-v115-darwin-arm64/

5) 重启开发服务并验证两个接口
   - npm run dev 或 pnpm dev
   - curl -H "x-user-id: demo-user-id" http://localhost:3001/api/series
   - curl -H "x-user-id: demo-user-id" http://localhost:3001/api/user/current-series

## 四、建议的环境变量

- NODE_ENV=development
- DEV_DB_PATH=.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<your-db-id>.sqlite
- REVALIDATE_PATHS="/series,/series/[seriesId]"

## 五、验证清单

- [ ] 本地 D1 迁移已应用（migrations/*.sql）
- [ ] .env.development 设置了 DEV_DB_PATH 指向 wrangler 的 SQLite 文件
- [ ] better-sqlite3 绑定正常（无 “Could not locate the bindings file” 报错）
- [ ] /api/series 与 /api/user/current-series 返回 200（需 x-user-id）
- [ ] 管理端上传响应包含 refreshedPaths
- [ ] 上传后系列列表与详情页显示新材料；训练页音频/字幕可加载