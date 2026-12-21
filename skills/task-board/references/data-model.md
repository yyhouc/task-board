# 任务板服务端与数据模型

## 服务端部署

服务端代码自包含在 `server/` 目录，无第三方依赖（Node 24 内置 `node:sqlite`）：

```bash
cd server
docker build -t task-board-server .
docker run -d --name task-board \
  -p 19999:19999 \
  -v task-board-data:/data \
  -e ADMIN_TOKEN=<管理员令牌> \
  task-board-server
```

- `ADMIN_USERNAME` / `ADMIN_PASSWORD`：Web 管理后台登录账号密码；未设置 `ADMIN_PASSWORD` 时首次启动随机生成并写入 `/data/admin-password.txt`，同时打印在启动日志中。
- `ADMIN_TOKEN`：管理员令牌（CLI / 兼容接口）；未设置时首次启动自动生成并保存到 `/data/admin-token.txt`，同时打印在启动日志中。
- `PORT`：监听端口，默认 `19999`。
- `PUBLIC_URL`：可选，对外访问地址（如 `https://www.yyhouc.com`）；设置后安装信息中的服务地址使用该值。
- `DATA_DIR`：数据目录，默认容器内 `/data`（需挂载持久化卷）。
- 也支持直接运行：`PORT=19999 DATA_DIR=./data node server/index.mjs`（Node >= 22.5）。

### 项目与令牌管理

管理员使用 `server/admin.mjs`（可在容器内 `docker exec` 执行）：

```bash
# 创建项目并生成读写令牌（令牌只显示一次）
docker exec task-board node admin.mjs create-project "合同项目" --key contract

# 生成只读令牌 / 追加令牌
docker exec task-board node admin.mjs create-token contract --label ci --role readonly

# 查看项目 / 令牌元数据 / 吊销令牌
docker exec task-board node admin.mjs list-projects
docker exec task-board node admin.mjs list-tokens contract
docker exec task-board node admin.mjs revoke-token <令牌ID>
```

- 每个项目独立数据库：`<DATA_DIR>/projects/<projectKey>/tasks.db`，项目之间数据完全隔离。
- 每个令牌绑定一个项目；服务端从令牌推导项目，客户端无法跨项目读写。
- 令牌分为 `write`（读写，默认）与 `readonly`（只读）。

## HTTP API

认证：`Authorization: Bearer <令牌>`（管理员令牌请求需额外带 `?project=<projectKey>`）。

| 方法与路径 | 说明 |
| --- | --- |
| `GET /api/health` | 健康检查（无需认证） |
| `GET /api/events` | SSE 实时事件流（`Authorization: Bearer` 或 `?token=`；管理员需 `?project=<项目标识>`）；推送 `state` 事件与 `project-deleted` 事件 |
| `GET /api/install-info` | 客户端安装信息（服务地址、版本、下载地址与安装命令，无需认证） |
| `GET /install` | 客户端安装指南页面（无需认证） |
| `GET /download/task-board-skill.zip` | 下载纯 Skill 压缩包（解压得 `task-board/`，可直接放入任意 IDE skills 目录） |
| `GET /download/task-board-skill.tgz` | 下载完整客户端离线包（含服务端源码，供 npm/CLI 场景） |
| `GET /api/state` | 当前令牌所属项目的完整看板状态（含所有任务、子任务、反馈） |
| `POST /api/tasks` | 新增任务 `{title, source, accept, owner, column, status, id}` |
| `PATCH /api/tasks/:id` | 更新任务 `{title, owner, status, fields, removeFields, block}` |
| `POST /api/tasks/:id/move` | 流转列 `{column, owner, status, by, keepColumn}` |
| `POST /api/tasks/:id/archive` | 归档任务（仅 `verified` 列） |
| `POST /api/tasks/:id/unarchive` | 恢复归档 |
| `POST /api/archive` | 批量归档 `{verifiedOnly: true}` |
| `POST /api/feedback` | 记录反馈 `{targetId, result, note, by, keepColumn}` |
| `POST /api/tasks/:id/subtasks` | 新增子任务 `{title, status, info, detail, subId}` |
| `PATCH /api/subtasks/:id` | 更新子任务 `{title, status, info, detail}` |
| `DELETE /api/subtasks/:id` | 删除子任务 |
| `POST /api/import` | 导入旧 tasks.json `{data, force}` |

管理接口（管理员登录后使用 Bearer 会话令牌，或使用 `ADMIN_TOKEN`）：

| 方法与路径 | 说明 |
| --- | --- |
| `POST /api/admin/login` | 管理员账号密码登录 `{username, password}`，返回会话令牌 |
| `POST /api/admin/logout` | 退出管理后台，注销当前会话 |
| `GET /api/admin/projects` | 全部项目列表 |
| `POST /api/admin/projects` | 创建项目 `{name, key}` |
| `DELETE /api/admin/projects/:key` | 删除项目（同时删除项目全部令牌与任务数据，不可恢复） |
| `GET /api/admin/tokens` | 全部项目的全部令牌元数据（含已吊销） |
| `GET /api/admin/projects/:key/tokens` | 指定项目令牌元数据列表（不含明文） |
| `POST /api/admin/projects/:key/tokens` | 生成令牌 `{label, role}`，返回明文一次 |
| `POST /api/admin/tokens/:id/revoke` | 吊销令牌（保留记录，客户端立即失效） |
| `DELETE /api/admin/tokens/:id` | 删除令牌（永久移除记录，客户端立即失效） |

所有写接口返回更新后的完整 `state` 结构；错误返回 `{ok:false, error:"..."}`。

## 数据模型（每个项目独立 SQLite）

- `tasks`：`id, seq, title, column_key, owner, owner_short, latest_date, archived, archived_at, created_at, updated_at`
- `task_fields`：`task_id, position, key, value`
- `task_blocks`：`task_id, position, title, body`
- `subtasks`：`task_id, position, id, title, status, info, detail`
- `feedbacks`：`id, target_type(task|subtask), target_id, at, by, result, note, resolved, resolved_at`

默认列：`todo`（未完成）、`doing`（进行中）、`done`（已完成）、`verified`（测试通过）。

列表按 `seq DESC` 倒序返回（最新任务在前）。`move` 到 `done` / `verified` 会自动把未处理反馈标为已处理；归档只允许 `verified` 列的任务，归档标记字段为 `archived` / `archivedAt`。

## 客户端配置

- 环境变量：`TASK_BOARD_URL`、`TASK_BOARD_TOKEN`（优先级最高）。
- 项目配置文件：项目内安装 Skill 时为 `<Skill目录>/config.json`（如 `.codebuddy/skills/task-board/config.json`，权限 600），并自动追加同目录 `.gitignore` 忽略 `config.json`；Skill 安装在项目外时为 `<项目根目录>/.task-board/config.json`。`--clear` 删除当前项目配置。
- 用户级全局默认配置：`~/.task-board/config.json`，使用 `--global` 写入 `default`，也可兼容旧版按项目目录保存的配置。
- 配置优先级：命令行参数 > 环境变量 > 项目配置 > 用户级旧配置/全局默认。
- 配置文件路径可用 `TASK_BOARD_CONFIG` 覆盖（作为项目配置文件路径）；用户级配置目录可用 `TASK_BOARD_HOME` 覆盖。

## 注入 AGENT.md

`npx task-board inject [--file AGENT.md]` 会把 `skills/task-board/templates/task-board-rule.md`（替换 `{{BOARD_URL}}` 为已配置的服务地址）写入目标文件的 `<!-- task-board:start --> ... <!-- task-board:end -->` 标记块；重复执行只替换该块。
