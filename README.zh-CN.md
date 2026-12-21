# task-board-skill

[English](README.md) | 简体中文

远程任务看板技能包：**服务端**（Node + SQLite + SSE 实时推送 + Dockerfile）+ **轻量 HTTP 客户端 CLI** + **SKILL.md / AGENT.md 注入模板**。产品域名标记：`www.yyhouc.com`。

- 客户端不启动任何本地常驻服务、不在项目内生成 `tasks.json` / `task-board.html` / 编辑器专属目录；项目内安装 Skill 时连接配置直接保存在 Skill 目录的 `config.json`（自动 `.gitignore`），无需单独的 `.task-board` 文件夹。
- Web 看板通过 SSE（`/api/events`）实时推送任务变更，多端/CLI 操作自动同步，无需手动刷新；界面支持中英双语切换。
- 服务端部署一次即可长期使用，数据存服务端 SQLite；每个项目一个独立令牌，服务端按令牌隔离项目数据。
- 任务列表倒序展示；`verified`（测试通过）列的任务可归档/恢复。
- 不依赖任何编辑器；通过 `npx task-board inject` 可把工作流规则幂等注入项目 `AGENT.md` / `AGENTS.md`。

## 一、部署服务端（Docker）

```bash
cd server
docker build -t task-board-server .

docker run -d --name task-board \
  -p 19999:19999 \
  -v task-board-data:/data \
  -e ADMIN_USERNAME=admin \
  -e ADMIN_PASSWORD=<你的强密码> \
  task-board-server
```

- 浏览器打开 `http://<服务器地址>:19999`：管理员使用账号密码登录（默认账号 `admin`；密码通过环境变量 `ADMIN_PASSWORD` 设置，未设置时首次启动随机生成并写入 `/data/admin-password.txt`，同时打印在 `docker logs task-board` 中），可查看全部项目与全部令牌、创建/删除项目、生成/吊销/删除令牌并进入任意项目看板；普通用户切换到「项目令牌」输入项目令牌进入对应项目看板。
- Web 看板支持新增任务、流转、反馈、归档/恢复，直接写服务端 SQLite；各任务列独立滚动；通过 SSE（`/api/events`）实时推送，其他客户端/CLI 的变更自动同步到页面，无需手动刷新；界面支持中英双语切换。
- 不设置 `ADMIN_TOKEN` 时，首次启动会自动生成管理员令牌并写入 `/data/admin-token.txt`，同时打印在 `docker logs task-board` 中（仅用于 CLI / 兼容旧接口，Web 端使用账号密码登录）。
- 服务端提供纯 Skill 安装指引：浏览器打开 `http://<服务器地址>:19999/install`（登录页与看板顶部均有「安装客户端」入口），可选择常用 IDE 编辑器或自定义 Skills 路径，按当前选择生成命令；可下载 `task-board-skill.zip`（解压得到纯 `task-board/` Skill 目录，不依赖 npm / 不产生 `node_modules`），页面与令牌弹窗均支持中英双语。
- 可选环境变量 `PUBLIC_URL`（如 `https://www.yyhouc.com`）：设置后安装命令与下载链接使用对外域名而非请求 Host。
- 数据目录 `/data` 已挂载卷，包含 `hub.db`（项目/令牌元数据）与 `projects/<项目标识>/tasks.db`（各项目独立数据库）。

### Web 管理后台

- 登录后进入「管理后台」，可查看**全部项目**及**全部令牌**（含已吊销令牌），支持新建项目、删除项目（连同项目全部令牌与任务数据一并清除）、为任意项目生成读写/只读令牌、吊销令牌、删除令牌（删除后令牌记录永久移除且立即失效）。
- 新生成令牌的明文只显示一次，弹窗中同时给出对应服务地址的客户端安装与 `config` 命令；`AGENT.md` 注入为可选勾选项，默认关闭。
- 点击项目「查看看板」或顶部项目下拉框可切换进入任意项目看板。

### 创建项目并生成令牌

```bash
# 创建项目并生成读写令牌（令牌明文只显示一次，请立即保存）
docker exec task-board node admin.mjs create-project "合同项目" --key contract

# 只读令牌 / 追加令牌
docker exec task-board node admin.mjs create-token contract --label readonly --role readonly

# 查看项目 / 令牌 / 吊销
docker exec task-board node admin.mjs list-projects
docker exec task-board node admin.mjs list-tokens contract
docker exec task-board node admin.mjs revoke-token <令牌ID>
docker exec task-board node admin.mjs delete-token <令牌ID>
docker exec task-board node admin.mjs delete-project <项目标识>
```

每个令牌绑定一个项目，客户端只能读写该令牌所属项目数据；项目间存储物理隔离。

## 二、安装客户端 Skill（任意 IDE Skills 目录）

推荐方式：部署服务端后访问 `http://<服务器地址>:19999/install`，下载 `task-board-skill.zip` 并解压到任意 IDE 的 skills 目录：

```bash
curl -fsSL http://<服务器地址>:19999/download/task-board-skill.zip -o task-board-skill.zip
mkdir -p .codebuddy/skills && unzip -o task-board-skill.zip -d .codebuddy/skills
```

解压后得到纯 Skill 目录 `.codebuddy/skills/task-board/`，仅包含 `SKILL.md`、`scripts/cli.mjs`、`templates/task-board-rule.md`、`references/data-model.md`，客户端脚本只依赖 Node.js >= 18，不需要 `npm install`，也不会把服务端源码装进项目。按 IDE 约定可替换为 `.claude/skills/`、`.cursor/skills/`、`.windsurf/skills/`、`.github/skills/`、`.agents/skills/`、`~/.codebuddy/skills/` 等目录（安装指南与令牌弹窗可选择常用 IDE 或输入自定义路径）；也可直接复制仓库中的 `skills/task-board/` 目录。

> 注意：不要用 `npm install -D task-board-skill` 作为 IDE Skill 安装方式；该 npm 包是完整仓库包（含服务端 `server/`、`bin/` 等），会整包落入 `node_modules`。如确实需要 `npx task-board` 命令行，可另行全局安装或使用完整 tgz（`/download/task-board-skill.tgz`）。

### 配置服务地址与令牌

方式一：环境变量（推荐，适配 CI / Agent 运行环境）

```bash
export TASK_BOARD_URL=http://<服务器地址>:19999
export TASK_BOARD_TOKEN=tb_xxx
```

方式二：项目级配置（项目内安装 Skill 时默认写入 `.codebuddy/skills/task-board/config.json`，权限 `600`，并自动生成同目录 `.gitignore` 防止令牌被提交；若 Skill 安装在项目外，则写入项目 `.task-board/config.json`）

```bash
node .codebuddy/skills/task-board/scripts/cli.mjs config --url http://<服务器地址>:19999 --token tb_xxx
node .codebuddy/skills/task-board/scripts/cli.mjs config          # 查看当前生效配置
node .codebuddy/skills/task-board/scripts/cli.mjs config --clear  # 清除当前项目配置
# 可选：写入用户级全局默认配置（~/.task-board/config.json）
node .codebuddy/skills/task-board/scripts/cli.mjs config --url http://<服务器地址>:19999 --token tb_xxx --global
```

配置优先级：命令行参数 > 环境变量 > 项目配置 > 用户级全局默认。令牌保存在项目配置文件（已自动 `.gitignore`）或环境变量中，**不要提交到仓库或写入 `AGENT.md`**。

> `config` 只配置服务地址与令牌，不会修改 `AGENT.md`。服务端令牌弹窗与 `/install` 页面生成的安装命令默认只执行 `config`；只有勾选「同时向项目 AGENT.md 注入工作流规则」后才会追加 `inject` 命令，避免所有 AI 对话都自动创建任务。

### 注入 AGENT.md

```bash
# 仅注入工作流规则（幂等，替换 <!-- task-board:start --> 标记块）
node .codebuddy/skills/task-board/scripts/cli.mjs inject --file AGENT.md

# 配置服务并注入（注入的命令会自动指向当前 Skill 内的 scripts/cli.mjs）
node .codebuddy/skills/task-board/scripts/cli.mjs init --url http://<服务器地址>:19999 --token tb_xxx
```

## 三、任务操作命令

```bash
npx task-board add --title "新增登录接口" --source "用户口述" --accept "接口返回 200"
npx task-board move T-001 doing --owner "主 Agent"
npx task-board move T-001 done --owner "主 Agent"
npx task-board move T-001 verified --owner "主 Agent"

npx task-board update T-001 --status "进行中" --field "改动文件=@changes.md"
npx task-board block T-001 --title "需求规格" --body-file spec.md

npx task-board subtask add T-001 --title "新增接口" --status "待开发" --info "摘要" --detail-file detail.md
npx task-board subtask update T-001-1 --status "已完成" --info "验证信息"
npx task-board subtask remove T-001-1

npx task-board feedback T-001 --result bug --note "点击提交无响应" --by "人工"
npx task-board feedback T-001-1 --result reject --note "子任务不通过" --by "人工"

npx task-board archive T-001          # 仅测试通过（verified）列可归档
npx task-board archive --verified     # 归档全部测试通过任务
npx task-board unarchive T-001        # 恢复归档

npx task-board list                   # 倒序展示未归档任务
npx task-board list --archived        # 倒序展示已归档任务
npx task-board list --all --json
npx task-board show T-001
```

旧版 `tasks.json` 数据可迁移到当前项目（令牌对应的项目）：

```bash
npx task-board import --input tasks.json
```

`--project <目录>` 可为指定项目目录读写配置；任务编号仅在项目内唯一。

## 四、打包与发布

```bash
npm pack          # 生成 task-board-skill-2.0.0.tgz
npm publish       # 发布到 npm（需先配置 registry 与登录）
```

## 五、目录结构

```text
.
├─ bin/task-board.mjs          # npx task-board 入口
├─ skills/task-board/
│  ├─ SKILL.md                 # Skill 定义（不挑编辑器）
│  ├─ scripts/cli.mjs          # HTTP 客户端 CLI
│  ├─ templates/task-board-rule.md  # AGENT.md 注入模板
│  └─ references/data-model.md # 服务端 API 与数据模型
└─ server/
   ├─ Dockerfile               # 服务端镜像（直接 docker build）
   ├─ index.mjs                # HTTP 服务 + Web 看板 + 管理后台 + API
   ├─ admin.mjs                # 项目/令牌管理 CLI
   ├─ store.mjs                # SQLite（node:sqlite）存储层
   ├─ operations.mjs           # 任务业务逻辑
   ├─ board-data.mjs           # Markdown 渲染与看板数据
   └─ assets/                  # Web 前端（board.* 看板/管理后台，install.* 安装指南，
                               # task-board-skill.zip 纯 Skill 包，task-board-skill.tgz 完整客户端包）
```

## 许可证

[MIT](LICENSE)
