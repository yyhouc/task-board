import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AuthStore, ProjectStore, formatNow, resolveAdminCredentials, resolveAdminToken, safeEqual } from './store.mjs';
import { buildBoardPayload } from './board-data.mjs';
import * as ops from './operations.mjs';

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(SERVER_DIR, 'data'));
const PORT = Number(process.env.PORT || 19999);
const HOST = process.env.HOST || '0.0.0.0';
const pkg = JSON.parse(fs.readFileSync(path.join(SERVER_DIR, 'package.json'), 'utf8'));

const ASSET_DIR = path.join(SERVER_DIR, 'assets');
const STATIC_FILES = {
  '/': { file: 'board.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'board.html', type: 'text/html; charset=utf-8' },
  '/install': { file: 'install.html', type: 'text/html; charset=utf-8' },
  '/install.html': { file: 'install.html', type: 'text/html; charset=utf-8' },
  '/assets/board.css': { file: 'board.css', type: 'text/css; charset=utf-8' },
  '/assets/board.js': { file: 'board.js', type: 'text/javascript; charset=utf-8' },
  '/assets/install.css': { file: 'install.css', type: 'text/css; charset=utf-8' },
  '/assets/install.js': { file: 'install.js', type: 'text/javascript; charset=utf-8' },
};
const staticContent = new Map();
for (const { file } of Object.values(STATIC_FILES)) {
  if (!staticContent.has(file)) {
    staticContent.set(file, fs.readFileSync(path.join(ASSET_DIR, file)));
  }
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const auth = new AuthStore({ dataDir: DATA_DIR });
const adminTokenInfo = resolveAdminToken(DATA_DIR, process.env);
const adminCredentials = resolveAdminCredentials(DATA_DIR, process.env);
const adminSessions = new Map();
const ADMIN_SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const INSTALL_PACKAGE = path.join(ASSET_DIR, 'task-board-skill.tgz');
const SKILL_ZIP = path.join(ASSET_DIR, 'task-board-skill.zip');
const SKILL_CLI = 'node .codebuddy/skills/task-board/scripts/cli.mjs';
const PUBLIC_URL = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
const BRAND_DOMAIN = 'www.yyhouc.com';
const projectStores = new Map();
const eventSubscribers = new Map();

function createAdminSession(username) {
  const now = Date.now();
  for (const [key, session] of adminSessions) {
    if (session.expiresAt <= now) adminSessions.delete(key);
  }
  const token = `tb_admin_sess_${crypto.randomBytes(24).toString('base64url')}`;
  const expiresAt = now + ADMIN_SESSION_TTL;
  adminSessions.set(token, { username, expiresAt });
  return { token, username, expiresAt };
}

function resolveAdminSession(token) {
  const session = adminSessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    adminSessions.delete(token);
    return null;
  }
  return session;
}

function requestOrigin(req) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `${HOST}:${PORT}`;
  return `${proto}://${host}`;
}

function getProjectStore(projectKey) {
  if (!projectStores.has(projectKey)) {
    projectStores.set(projectKey, new ProjectStore({ dataDir: DATA_DIR, projectKey }));
  }
  return projectStores.get(projectKey);
}

function addEventSubscriber(projectKey, res) {
  if (!eventSubscribers.has(projectKey)) eventSubscribers.set(projectKey, new Set());
  eventSubscribers.get(projectKey).add(res);
}

function removeEventSubscriber(projectKey, res) {
  const set = eventSubscribers.get(projectKey);
  if (!set) return;
  set.delete(res);
  if (!set.size) eventSubscribers.delete(projectKey);
}

function writeEvent(res, event, payload) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    /* 连接已断开 */
  }
}

function broadcastProjectState(projectKey, payload) {
  const subscribers = eventSubscribers.get(projectKey);
  if (!subscribers || !subscribers.size) return;
  const text = `event: state\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of subscribers) {
    try {
      res.write(text);
    } catch {
      subscribers.delete(res);
    }
  }
  if (!subscribers.size) eventSubscribers.delete(projectKey);
}

function broadcastProjectDeleted(projectKey) {
  const subscribers = eventSubscribers.get(projectKey);
  if (!subscribers || !subscribers.size) return;
  const text = `event: project-deleted\ndata: ${JSON.stringify({ projectKey })}\n\n`;
  for (const res of subscribers) {
    try {
      res.write(text);
      res.end();
    } catch {
      /* 连接已断开 */
    }
  }
  eventSubscribers.delete(projectKey);
}

function closeAllEventStreams() {
  for (const subscribers of eventSubscribers.values()) {
    for (const res of subscribers) {
      try {
        res.end();
      } catch {
        /* 忽略 */
      }
    }
  }
  eventSubscribers.clear();
}

function readIdentity(req, queryToken) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match ? match[1].trim() : String(queryToken || '').trim();
  if (!token) return null;
  const session = resolveAdminSession(token);
  if (session) return { kind: 'admin', username: session.username, sessionToken: token };
  if (safeEqual(token, adminTokenInfo.token)) return { kind: 'admin', username: adminCredentials.username };
  const info = auth.resolveToken(token);
  if (!info) return null;
  return { kind: 'project', ...info };
}

function resolveProject(req, url, identity, { write = false } = {}) {
  let projectKey;
  if (identity.kind === 'admin') {
    projectKey = url.searchParams.get('project') || req.headers['x-project-key'];
    if (!projectKey) throw new HttpError(400, '管理员令牌需要指定 ?project=<项目标识>');
  } else {
    const requested = url.searchParams.get('project');
    if (requested && requested !== identity.projectKey) {
      throw new HttpError(403, '令牌无权访问该项目');
    }
    if (write && identity.role !== 'write') {
      throw new HttpError(403, '只读令牌不能执行写操作');
    }
    projectKey = identity.projectKey;
  }
  const project = auth.getProject(String(projectKey));
  if (!project) throw new HttpError(404, `项目不存在：${projectKey}`);
  return project;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function sendStatic(res, pathname) {
  const entry = STATIC_FILES[pathname];
  if (!entry) return false;
  const body = staticContent.get(entry.file);
  const headers = {
    'Content-Type': entry.type,
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };
  if (entry.type.startsWith('text/html')) {
    headers['Content-Security-Policy'] =
      "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'";
  }
  res.writeHead(200, headers);
  res.end(body);
  return true;
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 5 * 1024 * 1024) throw new HttpError(413, '请求体过大（上限 5MB）');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not object');
    }
    return parsed;
  } catch {
    throw new HttpError(400, '请求体不是合法 JSON 对象');
  }
}

function stateFor(project, extra = {}, options = {}) {
  const store = getProjectStore(project.key);
  const payload = buildBoardPayload(store.load(), { generatedAt: formatNow() });
  const state = {
    ok: true,
    project: { key: project.key, name: project.name },
    ...payload,
    ...extra,
  };
  if (options.broadcast !== false) broadcastProjectState(project.key, state);
  return state;
}

function parseSegments(pathname) {
  return pathname
    .split('/')
    .filter(Boolean)
    .map(part => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
}

async function handleAdmin(req, res, url, method) {
  const seg = parseSegments(url.pathname);
  // ['api','admin','login'] / ['api','admin','logout']
  if (seg.length === 3 && seg[2] === 'login' && method === 'POST') {
    const body = await readJson(req);
    const username = String(body.username ?? '').trim();
    const password = String(body.password ?? '');
    if (!username || !password) {
      throw new HttpError(400, '请输入管理员账号和密码');
    }
    if (!safeEqual(username, adminCredentials.username) || !safeEqual(password, adminCredentials.password)) {
      throw new HttpError(401, '管理员账号或密码错误');
    }
    const session = createAdminSession(adminCredentials.username);
    return sendJson(res, 200, { ok: true, ...session, username: adminCredentials.username });
  }

  const identity = readIdentity(req);
  if (!identity || identity.kind !== 'admin') {
    throw new HttpError(401, '需要管理员登录');
  }

  if (seg.length === 3 && seg[2] === 'logout' && method === 'POST') {
    if (identity.sessionToken) adminSessions.delete(identity.sessionToken);
    return sendJson(res, 200, { ok: true });
  }

  // ['api','admin','projects'] / ['api','admin','projects',key,'tokens'] / ['api','admin','tokens',id]
  if (seg[2] === 'projects') {
    if (seg.length === 3 && method === 'GET') {
      return sendJson(res, 200, { ok: true, projects: auth.listProjects() });
    }
    if (seg.length === 3 && method === 'POST') {
      const body = await readJson(req);
      const project = auth.createProject({ name: body.name, key: body.key });
      return sendJson(res, 201, { ok: true, project });
    }
    if (seg.length === 4 && method === 'DELETE') {
      const projectKey = seg[3];
      const project = auth.getProject(projectKey);
      if (!project) throw new HttpError(404, `项目不存在：${projectKey}`);
      const store = projectStores.get(projectKey);
      if (store) {
        store.close();
        projectStores.delete(projectKey);
      }
      const deleted = auth.deleteProject(projectKey);
      broadcastProjectDeleted(projectKey);
      return sendJson(res, 200, { ok: true, project: deleted });
    }
    if (seg.length === 5 && seg[4] === 'tokens') {
      const projectKey = seg[3];
      if (method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          project: auth.getProject(projectKey),
          tokens: auth.listTokens(projectKey),
        });
      }
      if (method === 'POST') {
        const body = await readJson(req);
        const token = auth.createToken(projectKey, { label: body.label, role: body.role });
        return sendJson(res, 201, { ok: true, token });
      }
    }
  }
  if (seg[2] === 'tokens' && seg.length === 3 && method === 'GET') {
    return sendJson(res, 200, { ok: true, tokens: auth.listAllTokens() });
  }
  if (seg[2] === 'tokens' && seg.length === 5 && seg[4] === 'revoke' && method === 'POST') {
    const result = auth.revokeToken(seg[3]);
    return sendJson(res, 200, { ok: true, ...result });
  }
  if (seg[2] === 'tokens' && seg.length === 4 && method === 'DELETE') {
    const result = auth.deleteToken(seg[3]);
    return sendJson(res, 200, { ok: true, ...result });
  }
  throw new HttpError(404, '管理接口不存在');
}

async function handleProjectApi(req, res, url, method) {
  const identity = readIdentity(req);
  if (!identity) throw new HttpError(401, '未认证：请在 Authorization 头提供有效的 Bearer 令牌');
  const seg = parseSegments(url.pathname);

  if (seg.length === 2 && seg[1] === 'state' && method === 'GET') {
    const project = resolveProject(req, url, identity, { write: false });
    return sendJson(res, 200, stateFor(project, {}, { broadcast: false }));
  }

  if (seg.length === 2 && seg[1] === 'tasks' && method === 'POST') {
    const project = resolveProject(req, url, identity, { write: true });
    const result = ops.addTask(getProjectStore(project.key), await readJson(req));
    return sendJson(res, 201, stateFor(project, { taskId: result.taskId }));
  }

  if (seg.length === 2 && seg[1] === 'feedback' && method === 'POST') {
    const project = resolveProject(req, url, identity, { write: true });
    const body = await readJson(req);
    const result = ops.addFeedback(getProjectStore(project.key), body.targetId, body);
    return sendJson(res, 200, stateFor(project, { reopened: result.reopened }));
  }

  if (seg.length === 2 && seg[1] === 'archive' && method === 'POST') {
    const project = resolveProject(req, url, identity, { write: true });
    const body = await readJson(req);
    const result = ops.archiveTasks(getProjectStore(project.key), {
      verifiedOnly: body.verifiedOnly === true,
    });
    return sendJson(res, 200, stateFor(project, { archivedIds: result.archivedIds }));
  }

  if (seg.length === 2 && seg[1] === 'import' && method === 'POST') {
    const project = resolveProject(req, url, identity, { write: true });
    const body = await readJson(req);
    const result = ops.importLegacy(getProjectStore(project.key), body.data, {
      force: body.force === true,
    });
    return sendJson(res, 200, stateFor(project, { importedCount: result.importedCount }));
  }

  if (seg[1] === 'tasks' && seg.length >= 3) {
    const taskId = seg[2];
    if (seg.length === 3 && method === 'PATCH') {
      const project = resolveProject(req, url, identity, { write: true });
      ops.updateTask(getProjectStore(project.key), taskId, await readJson(req));
      return sendJson(res, 200, stateFor(project));
    }
    if (seg.length === 4 && seg[3] === 'move' && method === 'POST') {
      const project = resolveProject(req, url, identity, { write: true });
      const body = await readJson(req);
      ops.moveTask(getProjectStore(project.key), taskId, body.column, {
        owner: body.owner,
        status: body.status,
        by: body.by,
        keepColumn: body.keepColumn === true,
      });
      return sendJson(res, 200, stateFor(project));
    }
    if (seg.length === 4 && seg[3] === 'archive' && method === 'POST') {
      const project = resolveProject(req, url, identity, { write: true });
      const result = ops.archiveTasks(getProjectStore(project.key), { id: taskId });
      return sendJson(res, 200, stateFor(project, { archivedIds: result.archivedIds }));
    }
    if (seg.length === 4 && seg[3] === 'unarchive' && method === 'POST') {
      const project = resolveProject(req, url, identity, { write: true });
      ops.unarchiveTask(getProjectStore(project.key), taskId);
      return sendJson(res, 200, stateFor(project));
    }
    if (seg.length === 4 && seg[3] === 'subtasks' && method === 'POST') {
      const project = resolveProject(req, url, identity, { write: true });
      const result = ops.addSubtask(getProjectStore(project.key), taskId, await readJson(req));
      return sendJson(res, 201, stateFor(project, { subtaskId: result.subtaskId }));
    }
  }

  if (seg[1] === 'subtasks' && seg.length === 3) {
    const subId = seg[2];
    if (method === 'PATCH') {
      const project = resolveProject(req, url, identity, { write: true });
      ops.updateSubtask(getProjectStore(project.key), subId, await readJson(req));
      return sendJson(res, 200, stateFor(project));
    }
    if (method === 'DELETE') {
      const project = resolveProject(req, url, identity, { write: true });
      ops.removeSubtask(getProjectStore(project.key), subId);
      return sendJson(res, 200, stateFor(project));
    }
  }

  throw new HttpError(404, '接口不存在');
}

async function handleEvents(req, res, url) {
  const identity = readIdentity(req, url.searchParams.get('token'));
  if (!identity) {
    throw new HttpError(401, '未认证：请在 Authorization 头或 token 参数提供有效的令牌');
  }
  const project = resolveProject(req, url, identity, { write: false });
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    'X-Content-Type-Options': 'nosniff',
  });
  if (typeof res.flushHeaders === 'function') res.flushHeaders();
  res.write(': connected\n\n');
  addEventSubscriber(project.key, res);
  const initial = stateFor(project, {}, { broadcast: false });
  res.write(`event: state\ndata: ${JSON.stringify(initial)}\n\n`);
  const cleanup = () => removeEventSubscriber(project.key, res);
  req.on('close', cleanup);
  req.on('error', cleanup);
  res.on('close', cleanup);
  res.on('error', cleanup);
}

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1');
  const method = req.method.toUpperCase();

  if (method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      name: 'task-board-server',
      version: pkg.version,
      time: formatNow(),
    });
  }

  if (method === 'GET' && url.pathname === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }

  if (method === 'GET' && url.pathname === '/api/events') {
    return handleEvents(req, res, url);
  }

  if (method === 'GET' && url.pathname === '/api/install-info') {
    const origin = requestOrigin(req);
    const downloadAvailable = fs.existsSync(INSTALL_PACKAGE);
    const skillZipAvailable = fs.existsSync(SKILL_ZIP);
    return sendJson(res, 200, {
      ok: true,
      version: pkg.version,
      packageName: 'task-board-skill',
      skillName: 'task-board',
      brandDomain: BRAND_DOMAIN,
      publicUrl: PUBLIC_URL || '',
      origin,
      skillZipAvailable,
      skillZipPath: skillZipAvailable ? '/download/task-board-skill.zip' : '',
      downloadAvailable,
      downloadPath: downloadAvailable ? '/download/task-board-skill.tgz' : '',
      installPage: '/install',
      commands: {
        skillZip: skillZipAvailable
          ? `curl -fsSL ${origin}/download/task-board-skill.zip -o task-board-skill.zip && mkdir -p .codebuddy/skills && unzip -o task-board-skill.zip -d .codebuddy/skills`
          : '',
        skillCli: SKILL_CLI,
        configure: `${SKILL_CLI} config --url ${origin} --token <项目令牌>`,
        init: `${SKILL_CLI} init --url ${origin} --token <项目令牌>`,
        npmInstall: 'npm install -D task-board-skill',
        tgzInstall: downloadAvailable
          ? `curl -fsSL ${origin}/download/task-board-skill.tgz -o task-board-skill.tgz && npm install -D ./task-board-skill.tgz`
          : '',
      },
    });
  }

  if (method === 'GET' && url.pathname === '/download/task-board-skill.zip') {
    if (!fs.existsSync(SKILL_ZIP)) {
      throw new HttpError(404, 'Skill 压缩包尚未打包到服务端');
    }
    const body = fs.readFileSync(SKILL_ZIP);
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'Content-Length': body.length,
      'Content-Disposition': `attachment; filename="task-board-skill.zip"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return res.end(body);
  }

  if (method === 'GET' && url.pathname === '/download/task-board-skill.tgz') {
    if (!fs.existsSync(INSTALL_PACKAGE)) {
      throw new HttpError(404, '安装包尚未打包到服务端');
    }
    const body = fs.readFileSync(INSTALL_PACKAGE);
    res.writeHead(200, {
      'Content-Type': 'application/gzip',
      'Content-Length': body.length,
      'Content-Disposition': `attachment; filename="task-board-skill-${pkg.version}.tgz"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return res.end(body);
  }

  if (method === 'GET' && sendStatic(res, url.pathname)) return;

  if (url.pathname.startsWith('/api/admin/')) {
    return handleAdmin(req, res, url, method);
  }
  if (url.pathname.startsWith('/api/')) {
    return handleProjectApi(req, res, url, method);
  }
  throw new HttpError(404, '资源不存在');
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch(error => {
    const status = Number(error.status) || (error instanceof HttpError ? error.status : 400);
    if (!(error instanceof HttpError)) {
      console.error(`[task-board-server] ${req.method} ${req.url} 失败：`, error);
    }
    if (res.headersSent) {
      res.end();
      return;
    }
    sendJson(res, status >= 400 && status < 600 ? status : 400, {
      ok: false,
      error: error.message || '请求失败',
    });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[task-board-server] 已启动：http://${HOST}:${PORT}`);
  console.log(`[task-board-server] 数据目录：${DATA_DIR}`);
  console.log(`[task-board-server] 管理员账号：${adminCredentials.username}`);
  if (adminCredentials.source === 'env') {
    console.log('[task-board-server] 管理员密码来自环境变量 ADMIN_PASSWORD');
  } else if (adminCredentials.source === 'generated') {
    console.log(
      `[task-board-server] 已生成管理员密码并写入 ${path.join(DATA_DIR, 'admin-password.txt')}：`,
    );
    console.log(`  ${adminCredentials.password}`);
  } else {
    console.log(
      `[task-board-server] 管理员密码读取自 ${path.join(DATA_DIR, 'admin-password.txt')}`,
    );
  }
  if (adminTokenInfo.source === 'env') {
    console.log('[task-board-server] 管理令牌来自环境变量 ADMIN_TOKEN');
  } else if (adminTokenInfo.source === 'generated') {
    console.log(`[task-board-server] 已生成管理令牌并写入 ${path.join(DATA_DIR, 'admin-token.txt')}：`);
    console.log(`  ${adminTokenInfo.token}`);
  } else {
    console.log(`[task-board-server] 管理令牌读取自 ${path.join(DATA_DIR, 'admin-token.txt')}`);
  }
});

const heartbeatTimer = setInterval(() => {
  for (const subscribers of eventSubscribers.values()) {
    for (const res of subscribers) {
      try {
        res.write(': ping\n\n');
      } catch {
        /* 下一次 close 事件会清理 */
      }
    }
  }
}, 20000);
heartbeatTimer.unref();

function shutdown() {
  clearInterval(heartbeatTimer);
  closeAllEventStreams();
  server.close(() => {
    for (const store of projectStores.values()) store.close();
    auth.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
