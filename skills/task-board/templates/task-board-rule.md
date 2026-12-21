## 任务看板工作流（task-board）

本项目使用 `task-board` 客户端维护任务状态：数据存储在任务板服务端 SQLite，通过 CLI 调用服务端 API 读写；不在项目内生成任务文件，禁止手改服务端数据。

- 看板地址：{{BOARD_URL}}
- 配置方式：`{{CLI}} config --url <服务地址> --token <令牌>`（写入项目内 Skill 目录的 `config.json` 并自动 `.gitignore`；全局安装 Skill 时写入项目 `.task-board/config.json`；也可设置环境变量 `TASK_BOARD_URL`、`TASK_BOARD_TOKEN`）；令牌不要提交到仓库。
- 客户端命令 `node <Skill目录>/scripts/cli.mjs` 与 `npx task-board` 等价；通过 IDE Skill 使用时本文件已自动填入实际脚本路径，使用 `npx task-board` 需已安装对应 npm 包。
- 收到用户需求后，先录入任务再分析/编码：
  ```bash
  {{CLI}} add --title "<需求一句话>" --source "<用户原话或来源>" --accept "<可判定验收标准>"
  ```
- 认领/流转（默认任务按倒序展示，`verified` 为测试通过）：
  ```bash
  {{CLI}} move <ID> doing --owner "<负责人/Agent 名>"
  {{CLI}} move <ID> done --owner "<负责人/Agent 名>"
  {{CLI}} move <ID> verified --owner "<负责人/Agent 名>"
  ```
- 执行中更新详情（长文本可用 `--field "key=@文件"`、`--body-file`、`--info-file`、`--detail-file`）：
  ```bash
  {{CLI}} update <ID> --status "<状态>" --field "改动文件=@changes.md"
  {{CLI}} block <ID> --title "需求规格" --body-file spec.md
  {{CLI}} subtask add <ID> --title "<子任务>" --status "待开发" --info "<摘要>" --detail "<明细>"
  {{CLI}} subtask update <SUBTASK_ID> --status "已完成" --info "<验证信息>"
  ```
- 记录人工反馈 / BUG（任务或子任务编号均可；BUG / 不通过会让已完成/测试通过的任务退回进行中）：
  ```bash
  {{CLI}} feedback <ID> --result pass|bug|reject --note "<原文>" --by "人工"
  ```
- 测试通过的任务可归档/恢复：
  ```bash
  {{CLI}} archive <ID>
  {{CLI}} archive --verified
  {{CLI}} unarchive <ID>
  ```
- 查看任务（倒序）：
  ```bash
  {{CLI}} list
  {{CLI}} show <ID>
  ```
- 收尾前用 `{{CLI}} list` 核对状态与证据真实，不得编造未执行的验证；每个对话内及时同步任务状态，不要事后批量补账。
