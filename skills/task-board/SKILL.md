---
name: task-board
description: 远程任务看板客户端技能：通过 HTTP API 读写服务端 SQLite（Node 服务 + Dockerfile 可部署），支持项目令牌隔离、任务列表倒序、测试通过归档、子任务/人工反馈/BUG、AGENT.md 工作流注入；不依赖任何编辑器、不在项目内生成任务文件。当用户要求记录/流转/查询任务、反馈 BUG、归档任务、注入 AGENT.md 规则或部署任务板服务时使用。
---

# Task Board（远程服务端 + 轻量客户端）

数据结构与服务端部署见 `references/data-model.md`；注入 `AGENT.md` 的规则模板见 `templates/task-board-rule.md`。

**核心约束**：任务数据只存在任务板服务端 SQLite 中；AI 的一切任务交互必须通过 `scripts/cli.mjs` 客户端命令完成，禁止直接编辑服务端数据文件。

## 安装到任意 IDE Skills（纯 Skill 目录，无依赖）

本 Skill 目录已自带完整客户端，只需把 `task-board/` 目录放进 IDE 的 skills 目录即可使用，**不需要 `npm install`，也不会产生 `node_modules` / 服务端源码**。目录结构：

```text
task-board/
├─ SKILL.md                 # Skill 定义
├─ scripts/cli.mjs          # 自包含 HTTP 客户端（仅依赖 Node.js >= 18）
├─ templates/task-board-rule.md
└─ references/data-model.md
```

常见放置位置（按你所用 IDE 的约定选择，项目级或用户级均可）：

- `.codebuddy/skills/task-board/` 或 `~/.codebuddy/skills/task-board/`
- `.claude/skills/task-board/` 或 `~/.claude/skills/task-board/`
- `.agents/skills/task-board/` 等通用 Agent Skills 目录

服务端安装指南页 `http://<服务器地址>:19999/install` 提供 `task-board-skill.zip` 一键下载，解压后即得到上面的 `task-board/` 目录。

**客户端命令**：下文命令中的 `npx task-board` 与 `node <本Skill目录>/scripts/cli.mjs` 完全等价。以 IDE Skill 方式使用时，请在项目根目录执行 `node .codebuddy/skills/task-board/scripts/cli.mjs <命令>`（按实际 skills 目录替换；脚本也可直接执行 `./scripts/cli.mjs <命令>`）。所有命令支持 `--project <目录>`、`TASK_BOARD_URL` / `TASK_BOARD_TOKEN` 环境变量。

## 首次配置（项目级连接配置）

方式一：环境变量（推荐，适合 CI / Agent 运行环境）

```bash
export TASK_BOARD_URL=https://tasks.example.com
export TASK_BOARD_TOKEN=tb_xxx
```

方式二：项目级配置（项目内安装 Skill 时直接写入 Skill 目录下的 `.codebuddy/skills/task-board/config.json`，权限 `600`，并自动在该目录生成 `.gitignore` 忽略 `config.json`，不再额外创建 `.task-board` 文件夹；若 Skill 安装在项目外，则写入项目 `.task-board/config.json`）

```bash
node .codebuddy/skills/task-board/scripts/cli.mjs config --url https://tasks.example.com --token tb_xxx
# 查看当前配置（会显示配置文件路径与来源）
node .codebuddy/skills/task-board/scripts/cli.mjs config
# 清除当前项目配置
node .codebuddy/skills/task-board/scripts/cli.mjs config --clear
# 可选：保存为用户级全局默认配置（~/.task-board/config.json，供未配置的项目兜底）
node .codebuddy/skills/task-board/scripts/cli.mjs config --url https://tasks.example.com --token tb_xxx --global
```

- 配置优先级：命令行参数 > 环境变量 > 项目配置（项目内 Skill 目录 `config.json` 或项目 `.task-board/config.json`）> 用户级全局默认配置 / 旧版用户配置。
- 项目级配置只对当前项目目录生效；不同项目使用各自的项目令牌。
- `--project <目录>` 可为指定项目读写其配置文件。

令牌来自服务端管理员创建项目时生成（每项目独立令牌，服务端按令牌隔离项目数据）。项目配置文件已自动 `.gitignore`，不要把令牌提交到仓库或写入 `AGENT.md`。

## 注入 AGENT.md（可选能力）

**默认不要注入**：仅执行 `config` 不会修改 `AGENT.md`，避免所有对话都自动创建任务。只有当用户明确要求“把任务看板能力注入到 AGENT.md / AGENTS.md”或需要按看板工作流自动管理任务时，才执行 `inject` 或 `init`：

```bash
node .codebuddy/skills/task-board/scripts/cli.mjs inject --file AGENT.md
# 或同时配置服务并注入：
node .codebuddy/skills/task-board/scripts/cli.mjs init --url https://tasks.example.com --token tb_xxx
```

- 规则写入 `<!-- task-board:start -->` 与 `<!-- task-board:end -->` 之间，重复执行幂等替换；`AGENT.md` 不存在时创建，已有内容保留。
- 通过 Skill 脚本执行 `init` / `inject` 时，注入的命令会自动使用当前 Skill 内的 `scripts/cli.mjs` 路径（无需全局安装 `npx task-board`）。
- 注入内容不含令牌；不同项目的 `AGENT.md` 按各自目录配置对应项目的服务令牌。

## 任务操作命令

```bash
# 录入需求（分析/编码之前；默认 todo 列，自动编号 T-NNN）
npx task-board add --title "<需求一句话>" --source "<来源>" --accept "<验收标准>"

# 认领 / 流转（任务列表按倒序展示）
npx task-board move <ID> doing --owner "<负责人/Agent 名>"
npx task-board move <ID> done --owner "<负责人/Agent 名>"
npx task-board move <ID> verified --owner "<负责人/Agent 名>"

# 更新任务详情（--field 值以 @ 开头时读取文件内容）
npx task-board update <ID> --title "<新标题>" --owner "<负责人>" --status "<状态>"
npx task-board update <ID> --field "测试证据=单测 10/10 通过" --field "改动文件=@changes.md"
npx task-board update <ID> --remove-field "<字段名>"

# 附加块（如需求规格）
npx task-board block <ID> --title "需求规格" --body-file spec.md

# 子任务（摘要 info 与明细 detail 分开存储）
npx task-board subtask add <ID> --title "<子任务标题>" --status "待开发" --info "<摘要>" --detail "<明细>"
npx task-board subtask update <SUBTASK_ID> --status "已完成" --info "<验证信息>" --detail-file detail.md
npx task-board subtask remove <SUBTASK_ID>

# 人工反馈 / BUG（任务或子任务编号均可）
npx task-board feedback <ID> --result pass --note "验收通过" --by "人工"
npx task-board feedback <ID> --result bug --note "点击提交无响应" --by "人工"
npx task-board feedback <ID> --result reject --note "验收不通过" --by "人工"
npx task-board feedback T-001-1 --result bug --note "子任务问题" --by "人工"

# 测试通过任务归档 / 恢复
npx task-board archive <ID>
npx task-board archive --verified
npx task-board unarchive <ID>

# 查询（倒序）
npx task-board list [--archived | --all] [--json]
npx task-board show <ID>

# 旧 tasks.json 迁移到当前项目
npx task-board import --input tasks.json
```

- `move <ID> done|verified` 会自动把该任务及其子任务未处理的 BUG / 不通过反馈标为已处理。
- 子任务收到 BUG / 不通过反馈时：若子任务处于已完成/已验证/测试通过等状态则置为「待修复」；若主任务处于已完成/测试通过则默认退回「进行中」（`--keep-column` 可禁止）。
- 只有处于 `verified`（测试通过）列的任务可以归档；归档任务在 Web 看板的「已归档」视图查看，可按归档时间倒序并恢复。

## Web 看板

- 服务端部署后浏览器打开服务地址（默认端口 `19999` 或域名）：管理员账号密码登录（默认账号 `admin`，密码通过 `ADMIN_PASSWORD` 设置，未设置时首次启动随机生成并写入 `/data/admin-password.txt`）进入管理后台，可查看全部项目与全部令牌、创建项目/令牌、吊销令牌并切换进入任意项目看板；普通用户切换「项目令牌」标签输入项目令牌进入对应项目看板。
- 看板支持新增任务、流转、反馈、归档/恢复直接写服务端 SQLite，各任务列独立滚动；通过 SSE 实时推送，其他客户端/CLI 的变更会自动同步到页面，无需手动刷新。
- 界面支持中英双语切换（右上角 EN/中文），产品域名标记 `www.yyhouc.com`。
- 客户端安装指引：访问 `http://<服务器地址>:19999/install`，包含 npm / 离线 tgz 安装包（`/download/task-board-skill.tgz`）/ 手动复制三种方式及配置命令。
- 服务端为独立 Docker 镜像（见 `server/Dockerfile`）；skill 客户端不启动任何本地服务、不生成 `tasks.json` / `task-board.html` / 编辑器专属目录。

## 验证要求

- 每个对话收尾前用 `npx task-board list` 确认任务状态与证据真实；不得编造未执行的验证。
- 收到用户 BUG / 验收意见时必须通过 `npx task-board feedback` 记录。
