# task-board-skill

English | [简体中文](README.zh-CN.md)

A remote task board skill kit: **server** (Node + SQLite + real-time SSE push + Dockerfile) + **lightweight HTTP client CLI** + **SKILL.md / AGENT.md injection template**. Product domain mark: `www.yyhouc.com`.

- The client starts no local long-running service and creates no `tasks.json`, `task-board.html`, or editor-specific directories inside your project. When the Skill is installed inside a project, connection settings live in `config.json` inside the Skill directory (auto-added to `.gitignore`) — no separate `.task-board` folder is needed.
- The web board pushes task changes in real time over SSE (`/api/events`); changes made by other clients or the CLI are synced automatically without manual refresh; the UI supports English / Chinese switching.
- Deploy the server once and use it long-term; data is stored in server-side SQLite. Each project has its own token, and the server isolates project data by token.
- Task lists are shown in reverse order; tasks in the `verified` (tests passed) column can be archived / restored.
- Editor-agnostic: run `npx task-board inject` to idempotently inject workflow rules into your project's `AGENT.md` / `AGENTS.md`.

## 1. Deploy the server (Docker)

```bash
cd server
docker build -t task-board-server .

docker run -d --name task-board \
  -p 19999:19999 \
  -v task-board-data:/data \
  -e ADMIN_USERNAME=admin \
  -e ADMIN_PASSWORD=<your-strong-password> \
  task-board-server
```

- Open `http://<server-host>:19999` in a browser: administrators log in with username and password (default username `admin`; set the password via the `ADMIN_PASSWORD` environment variable). If `ADMIN_PASSWORD` is not set, a random password is generated on first start, written to `/data/admin-password.txt` (mode `600`), and printed once in `docker logs task-board`. Administrators can see all projects and all tokens, create / delete projects, generate / revoke / delete tokens, and open any project board. Regular users switch to the "Project Token" tab and enter a project token to open the corresponding board.
- The web board supports adding tasks, moving tasks, leaving feedback, and archiving / restoring, writing directly to server-side SQLite; each column scrolls independently; changes from other clients / CLI sync to the page in real time via SSE (`/api/events`) without manual refresh; the UI supports English / Chinese switching.
- If `ADMIN_TOKEN` is not set, an admin token is generated on first start, written to `/data/admin-token.txt`, and printed once in `docker logs task-board` (for CLI / legacy endpoints only; the web UI uses username + password login).
- The server provides a pure Skill installation guide at `http://<server-host>:19999/install` (also reachable from the "Install Client" entry on the login page and board header): pick a common IDE or a custom Skills path and the page generates commands for the current selection; `task-board-skill.zip` can be downloaded there (unzipping yields a pure `task-board/` Skill directory with no npm dependency and no `node_modules`). The page and token modal are both bilingual.
- Optional environment variable `PUBLIC_URL` (e.g. `https://www.yyhouc.com`): when set, installation commands and download links use this public URL instead of the request Host.
- The `/data` volume holds `hub.db` (project / token metadata) and `projects/<project-key>/tasks.db` (one database per project).

### Web admin console

- After logging in you enter the "Admin Console", where you can view **all projects** and **all tokens** (including revoked ones). You can create projects, delete projects (removes all of the project's tokens and task data), generate read-write / read-only tokens for any project, revoke tokens, and delete tokens (the token record is permanently removed and the token becomes invalid immediately).
- A newly generated token's plaintext is shown only once; the modal also provides the client installation and `config` commands for the current server address. Injecting into `AGENT.md` is an optional checkbox, off by default.
- Click "View Board" on a project or use the project dropdown at the top to switch to any project board.

### Create a project and generate a token

```bash
# Create a project and generate a read-write token (plaintext is shown only once — save it now)
docker exec task-board node admin.mjs create-project "Contract Project" --key contract

# Read-only token / additional token
docker exec task-board node admin.mjs create-token contract --label readonly --role readonly

# List projects / tokens, revoke or delete
docker exec task-board node admin.mjs list-projects
docker exec task-board node admin.mjs list-tokens contract
docker exec task-board node admin.mjs revoke-token <token-id>
docker exec task-board node admin.mjs delete-token <token-id>
docker exec task-board node admin.mjs delete-project <project-key>
```

Each token is bound to one project; a client can only read and write data of the project its token belongs to; projects are physically isolated in storage.

## 2. Install the client Skill (any IDE skills directory)

Recommended: deploy the server first, then open `http://<server-host>:19999/install` and download `task-board-skill.zip`, or fetch it directly:

```bash
curl -fsSL http://<server-host>:19999/download/task-board-skill.zip -o task-board-skill.zip
mkdir -p .codebuddy/skills && unzip -o task-board-skill.zip -d .codebuddy/skills
```

Unzipping produces a pure Skill directory `.codebuddy/skills/task-board/` containing only `SKILL.md`, `scripts/cli.mjs`, `templates/task-board-rule.md`, and `references/data-model.md`. The client script only requires Node.js >= 18, needs no `npm install`, and never installs server source into your project. Following your IDE's convention, replace `.codebuddy/skills/` with `.claude/skills/`, `.cursor/skills/`, `.windsurf/skills/`, `.github/skills/`, `.agents/skills/`, `~/.codebuddy/skills/`, etc. (the installation guide and token modal let you pick a common IDE or type a custom path). You can also copy the `skills/task-board/` directory from this repository directly.

> Note: do not use `npm install -D task-board-skill` as the IDE Skill installation method. That npm package is the full repository package (including `server/`, `bin/`, etc.) and would drop the whole thing into `node_modules`. If you need the `npx task-board` CLI, install it globally or use the full tgz package (`/download/task-board-skill.tgz`).

### Configure server URL and token

Option 1: environment variables (recommended, works well in CI / agent environments)

```bash
export TASK_BOARD_URL=http://<server-host>:19999
export TASK_BOARD_TOKEN=tb_xxx
```

Option 2: project-level config. When the Skill is installed inside a project, it is written to `.codebuddy/skills/task-board/config.json` with mode `600`, and a `.gitignore` is created in the same directory so the token cannot be committed. If the Skill is installed outside the project, it is written to `.task-board/config.json` in the project.

```bash
node .codebuddy/skills/task-board/scripts/cli.mjs config --url http://<server-host>:19999 --token tb_xxx
node .codebuddy/skills/task-board/scripts/cli.mjs config          # show effective config
node .codebuddy/skills/task-board/scripts/cli.mjs config --clear  # clear current project config
# Optional: write user-level global default (~/.task-board/config.json)
node .codebuddy/skills/task-board/scripts/cli.mjs config --url http://<server-host>:19999 --token tb_xxx --global
```

Config precedence: command-line flags > environment variables > project config > user-level global default. Tokens are stored in the project config file (auto-ignored by git) or environment variables — **never commit them or write them into `AGENT.md`**.

> `config` only sets the server URL and token; it never modifies `AGENT.md`. Installation commands generated by the token modal and the `/install` page only run `config` by default; the `inject` command is appended only when "also inject workflow rules into project AGENT.md" is checked, so you don't force every AI conversation to create tasks automatically.

### Inject into AGENT.md

```bash
# Inject workflow rules only (idempotent; replaces the <!-- task-board:start --> marker block)
node .codebuddy/skills/task-board/scripts/cli.mjs inject --file AGENT.md

# Configure the server and inject (injected commands point to scripts/cli.mjs inside this Skill)
node .codebuddy/skills/task-board/scripts/cli.mjs init --url http://<server-host>:19999 --token tb_xxx
```

## 3. Task commands

```bash
npx task-board add --title "Add login API" --source "User request" --accept "API returns 200"
npx task-board move T-001 doing --owner "Main Agent"
npx task-board move T-001 done --owner "Main Agent"
npx task-board move T-001 verified --owner "Main Agent"

npx task-board update T-001 --status "In progress" --field "Changed files=@changes.md"
npx task-board block T-001 --title "Requirement spec" --body-file spec.md

npx task-board subtask add T-001 --title "Add endpoint" --status "To do" --info "summary" --detail-file detail.md
npx task-board subtask update T-001-1 --status "Done" --info "verification notes"
npx task-board subtask remove T-001-1

npx task-board feedback T-001 --result bug --note "Submit button does nothing" --by "human"
npx task-board feedback T-001-1 --result reject --note "Subtask rejected" --by "human"

npx task-board archive T-001          # only tasks in the verified column can be archived
npx task-board archive --verified     # archive all verified tasks
npx task-board unarchive T-001        # restore an archived task

npx task-board list                   # show non-archived tasks in reverse order
npx task-board list --archived        # show archived tasks in reverse order
npx task-board list --all --json
npx task-board show T-001
```

Legacy `tasks.json` data can be migrated into the current project (the project bound to your token):

```bash
npx task-board import --input tasks.json
```

`--project <dir>` reads and writes config for the specified project directory; task IDs are unique only within a project.

## 4. Package and publish

```bash
npm pack          # produces task-board-skill-2.0.0.tgz
npm publish       # publish to npm (configure registry and log in first)
```

## 5. Repository layout

```text
.
├─ bin/task-board.mjs          # `npx task-board` entry point
├─ skills/task-board/
│  ├─ SKILL.md                 # Skill definition (editor-agnostic)
│  ├─ scripts/cli.mjs          # HTTP client CLI
│  ├─ templates/task-board-rule.md  # AGENT.md injection template
│  └─ references/data-model.md # Server API and data model
└─ server/
   ├─ Dockerfile               # Server image (plain docker build)
   ├─ index.mjs                # HTTP server + web board + admin console + API
   ├─ admin.mjs                # Project / token management CLI
   ├─ store.mjs                # SQLite (node:sqlite) storage layer
   ├─ operations.mjs           # Task business logic
   ├─ board-data.mjs           # Markdown rendering and board data
   └─ assets/                  # Web frontend (board.* board/admin, install.* install guide,
                               # task-board-skill.zip pure Skill bundle, task-board-skill.tgz full client package)
```

## License

[MIT](LICENSE)
