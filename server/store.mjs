import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const DEFAULT_COLUMNS = [
  { key: 'todo', label: '未完成', sub: '需求池（待认领）', accent: '#64748b' },
  { key: 'doing', label: '进行中', sub: '已认领 · 执行中', accent: '#e5484d' },
  { key: 'done', label: '已完成', sub: '开发自测通过', accent: '#f59e0b' },
  { key: 'verified', label: '测试通过', sub: '验收可交付', accent: '#16a34a' },
];

const pad = value => String(value).padStart(2, '0');

export function formatNow(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function todayStamp(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function safeEqual(left, right) {
  const a = Buffer.from(String(left ?? ''));
  const b = Buffer.from(String(right ?? ''));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export const DEFAULT_ADMIN_USERNAME = 'admin';

export function resolveAdminCredentials(dataDir, env = process.env) {
  const username = String(env.ADMIN_USERNAME ?? '').trim() || DEFAULT_ADMIN_USERNAME;
  const fromEnv = String(env.ADMIN_PASSWORD ?? '');
  if (fromEnv) return { username, password: fromEnv, source: 'env' };
  const file = path.join(dataDir, 'admin-password.txt');
  if (fs.existsSync(file)) {
    const saved = fs.readFileSync(file, 'utf8').trim();
    if (saved) return { username, password: saved, source: 'file' };
  }
  const password = crypto.randomBytes(12).toString('base64url');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(file, `${password}\n`, { mode: 0o600 });
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* 部分文件系统不支持 chmod */
  }
  return { username, password, source: 'generated' };
}

export function resolveAdminToken(dataDir, env = process.env) {
  const fromEnv = String(env.ADMIN_TOKEN ?? '').trim();
  if (fromEnv) return { token: fromEnv, source: 'env' };
  const file = path.join(dataDir, 'admin-token.txt');
  if (fs.existsSync(file)) {
    const saved = fs.readFileSync(file, 'utf8').trim();
    if (saved) return { token: saved, source: 'file' };
  }
  const token = `tb_admin_${crypto.randomBytes(24).toString('base64url')}`;
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(file, `${token}\n`, { mode: 0o600 });
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* 部分文件系统不支持 chmod */
  }
  return { token, source: 'generated' };
}

export class AuthStore {
  constructor({ dataDir }) {
    this.dataDir = path.resolve(dataDir);
    fs.mkdirSync(path.join(this.dataDir, 'projects'), { recursive: true });
    this.db = new DatabaseSync(path.join(this.dataDir, 'hub.db'));
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tokens (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL DEFAULT 'write',
        created_at TEXT NOT NULL,
        last_used_at TEXT,
        revoked INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_tokens_project ON tokens(project_id);
    `);
  }

  createProject({ name, key }) {
    const projectName = String(name ?? '').trim();
    if (!projectName) throw new Error('项目名称不能为空');
    let projectKey = key ? String(key).trim().toLowerCase() : '';
    if (projectKey) {
      if (!/^[a-z0-9][a-z0-9_-]{1,63}$/.test(projectKey)) {
        throw new Error('项目标识只能包含小写字母、数字、- 或 _，长度 2~64');
      }
    } else {
      const slug =
        projectName
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 24) || 'project';
      projectKey = `${slug}-${crypto.randomBytes(3).toString('hex')}`;
    }
    const existing = this.db.prepare('SELECT id FROM projects WHERE id = ?').get(projectKey);
    if (existing) throw new Error(`项目标识已存在：${projectKey}`);
    const createdAt = formatNow();
    this.db.prepare('INSERT INTO projects (id, name, created_at) VALUES (?, ?, ?)').run(
      projectKey,
      projectName,
      createdAt,
    );
    fs.mkdirSync(path.join(this.dataDir, 'projects', projectKey), { recursive: true });
    return { key: projectKey, name: projectName, createdAt };
  }

  getProject(key) {
    const row = this.db.prepare('SELECT id, name, created_at FROM projects WHERE id = ?').get(key);
    return row ? { key: row.id, name: row.name, createdAt: row.created_at } : null;
  }

  deleteProject(key) {
    const project = this.getProject(key);
    if (!project) throw new Error(`项目不存在：${key}`);
    this.db.exec('BEGIN');
    try {
      this.db.prepare('DELETE FROM tokens WHERE project_id = ?').run(project.key);
      this.db.prepare('DELETE FROM projects WHERE id = ?').run(project.key);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    fs.rmSync(path.join(this.dataDir, 'projects', project.key), { recursive: true, force: true });
    return { key: project.key, name: project.name };
  }

  listProjects() {
    const rows = this.db
      .prepare(
        `SELECT p.id, p.name, p.created_at,
                (SELECT COUNT(*) FROM tokens t WHERE t.project_id = p.id AND t.revoked = 0) AS token_count
         FROM projects p ORDER BY p.created_at DESC, p.id ASC`,
      )
      .all();
    return rows.map(row => ({
      key: row.id,
      name: row.name,
      createdAt: row.created_at,
      tokenCount: Number(row.token_count ?? 0),
    }));
  }

  createToken(projectKey, { label = '', role = 'write' } = {}) {
    const project = this.getProject(projectKey);
    if (!project) throw new Error(`项目不存在：${projectKey}`);
    const tokenRole = String(role || 'write').trim().toLowerCase();
    if (!['write', 'readonly'].includes(tokenRole)) {
      throw new Error('role 只能是 write 或 readonly');
    }
    const createdAt = formatNow();
    let token = '';
    let id = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      id = crypto.randomBytes(4).toString('hex');
      token = `tb_${crypto.randomBytes(24).toString('base64url')}`;
      const tokenHash = hashToken(token);
      try {
        this.db
          .prepare(
            `INSERT INTO tokens (id, project_id, token_hash, label, role, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(id, project.key, tokenHash, String(label ?? '').trim(), tokenRole, createdAt);
        return {
          id,
          token,
          projectKey: project.key,
          projectName: project.name,
          label: String(label ?? '').trim(),
          role: tokenRole,
          createdAt,
        };
      } catch (error) {
        if (!/UNIQUE|PRIMARY/i.test(String(error.message))) throw error;
      }
    }
    throw new Error('生成令牌失败，请重试');
  }

  listTokens(projectKey) {
    const project = this.getProject(projectKey);
    if (!project) throw new Error(`项目不存在：${projectKey}`);
    return this.db
      .prepare(
        `SELECT id, label, role, created_at, last_used_at, revoked
         FROM tokens WHERE project_id = ? ORDER BY created_at DESC, id ASC`,
      )
      .all(projectKey)
      .map(row => ({
        id: row.id,
        label: row.label,
        role: row.role,
        createdAt: row.created_at,
        lastUsedAt: row.last_used_at || '',
        revoked: Boolean(row.revoked),
      }));
  }

  listAllTokens() {
    return this.db
      .prepare(
        `SELECT t.id, t.project_id, p.name AS project_name, t.label, t.role,
                t.created_at, t.last_used_at, t.revoked
         FROM tokens t JOIN projects p ON p.id = t.project_id
         ORDER BY t.created_at DESC, t.id ASC`,
      )
      .all()
      .map(row => ({
        id: row.id,
        projectKey: row.project_id,
        projectName: row.project_name,
        label: row.label,
        role: row.role,
        createdAt: row.created_at,
        lastUsedAt: row.last_used_at || '',
        revoked: Boolean(row.revoked),
      }));
  }

  revokeToken(tokenId) {
    const row = this.db.prepare('SELECT id FROM tokens WHERE id = ?').get(tokenId);
    if (!row) throw new Error(`令牌不存在：${tokenId}`);
    this.db.prepare('UPDATE tokens SET revoked = 1 WHERE id = ?').run(tokenId);
    return { id: tokenId };
  }

  deleteToken(tokenId) {
    const row = this.db.prepare('SELECT id FROM tokens WHERE id = ?').get(tokenId);
    if (!row) throw new Error(`令牌不存在：${tokenId}`);
    this.db.prepare('DELETE FROM tokens WHERE id = ?').run(tokenId);
    return { id: tokenId };
  }

  resolveToken(token) {
    const raw = String(token ?? '').trim();
    if (!raw) return null;
    const row = this.db
      .prepare(
        `SELECT t.id, t.project_id, t.label, t.role, t.revoked, p.name AS project_name
         FROM tokens t JOIN projects p ON p.id = t.project_id
         WHERE t.token_hash = ?`,
      )
      .get(hashToken(raw));
    if (!row || row.revoked) return null;
    this.db.prepare('UPDATE tokens SET last_used_at = ? WHERE id = ?').run(formatNow(), row.id);
    return {
      id: row.id,
      projectKey: row.project_id,
      projectName: row.project_name,
      label: row.label,
      role: row.role,
    };
  }

  close() {
    try {
      this.db.close();
    } catch {
      /* 已关闭 */
    }
  }
}

const PROJECT_SCHEMA = `
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    seq INTEGER NOT NULL,
    title TEXT NOT NULL,
    column_key TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT '',
    owner_short TEXT NOT NULL DEFAULT '',
    latest_date TEXT,
    archived INTEGER NOT NULL DEFAULT 0,
    archived_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS task_fields (
    task_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (task_id, position)
  );
  CREATE TABLE IF NOT EXISTS task_blocks (
    task_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    PRIMARY KEY (task_id, position)
  );
  CREATE TABLE IF NOT EXISTS subtasks (
    task_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT '',
    info TEXT NOT NULL DEFAULT '',
    detail TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS idx_subtasks_task ON subtasks(task_id, position);
  CREATE TABLE IF NOT EXISTS feedbacks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    at TEXT NOT NULL,
    "by" TEXT NOT NULL DEFAULT '',
    result TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    resolved INTEGER NOT NULL DEFAULT 0,
    resolved_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_feedbacks_target ON feedbacks(target_type, target_id);
`;

function mapFeedbackRow(row) {
  const feedback = {
    at: row.at,
    by: row.by,
    result: row.result,
    note: row.note,
    resolved: Boolean(row.resolved),
  };
  if (row.resolved_at) feedback.resolvedAt = row.resolved_at;
  return feedback;
}

export class ProjectStore {
  constructor({ dataDir, projectKey }) {
    this.projectKey = projectKey;
    this.dir = path.join(path.resolve(dataDir), 'projects', projectKey);
    fs.mkdirSync(this.dir, { recursive: true });
    this.db = new DatabaseSync(path.join(this.dir, 'tasks.db'));
    this.db.exec(PROJECT_SCHEMA);
  }

  load() {
    const tasks = this.db
      .prepare(
        `SELECT id, seq, title, column_key, owner, owner_short, latest_date,
                archived, archived_at, created_at, updated_at
         FROM tasks ORDER BY seq DESC`,
      )
      .all();
    const fieldsByTask = new Map();
    for (const row of this.db
      .prepare('SELECT task_id, key, value FROM task_fields ORDER BY task_id ASC, position ASC')
      .all()) {
      if (!fieldsByTask.has(row.task_id)) fieldsByTask.set(row.task_id, []);
      fieldsByTask.get(row.task_id).push({ key: row.key, value: row.value });
    }
    const blocksByTask = new Map();
    for (const row of this.db
      .prepare('SELECT task_id, title, body FROM task_blocks ORDER BY task_id ASC, position ASC')
      .all()) {
      if (!blocksByTask.has(row.task_id)) blocksByTask.set(row.task_id, []);
      blocksByTask.get(row.task_id).push({ title: row.title, body: row.body });
    }
    const subtasksByTask = new Map();
    const subtaskFeedback = new Map();
    for (const row of this.db
      .prepare(
        `SELECT task_id, id, title, status, info, detail
         FROM subtasks ORDER BY task_id ASC, position ASC`,
      )
      .all()) {
      if (!subtasksByTask.has(row.task_id)) subtasksByTask.set(row.task_id, []);
      const subtask = {
        id: row.id,
        title: row.title,
        status: row.status,
        info: row.info,
        detail: row.detail,
        feedbacks: [],
      };
      subtaskFeedback.set(row.id, subtask.feedbacks);
      subtasksByTask.get(row.task_id).push(subtask);
    }
    const taskFeedback = new Map();
    for (const row of this.db
      .prepare(
        `SELECT target_type, target_id, at, "by" AS by, result, note, resolved, resolved_at
         FROM feedbacks ORDER BY id ASC`,
      )
      .all()) {
      const feedback = mapFeedbackRow(row);
      if (row.target_type === 'task') {
        if (!taskFeedback.has(row.target_id)) taskFeedback.set(row.target_id, []);
        taskFeedback.get(row.target_id).push(feedback);
      } else if (row.target_type === 'subtask') {
        const list = subtaskFeedback.get(row.target_id);
        if (list) list.push(feedback);
      }
    }

    return {
      columns: DEFAULT_COLUMNS.map(column => ({ ...column })),
      tasks: tasks.map(task => ({
        id: task.id,
        seq: Number(task.seq),
        title: task.title,
        column: task.column_key,
        owner: task.owner,
        ownerShort: task.owner_short,
        latestDate: task.latest_date || null,
        archived: Boolean(task.archived),
        archivedAt: task.archived_at || null,
        createdAt: task.created_at,
        updatedAt: task.updated_at,
        fields: fieldsByTask.get(task.id) || [],
        blocks: blocksByTask.get(task.id) || [],
        subtasks: subtasksByTask.get(task.id) || [],
        feedbacks: taskFeedback.get(task.id) || [],
      })),
    };
  }

  save(data) {
    const tasks = Array.isArray(data.tasks) ? data.tasks : [];
    const rows = tasks.map((task, index) => {
      const seq = Number.isFinite(Number(task.seq)) ? Number(task.seq) : index + 1;
      return { ...task, seq };
    });
    const insertTask = this.db.prepare(
      `INSERT INTO tasks (id, seq, title, column_key, owner, owner_short, latest_date,
                          archived, archived_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertField = this.db.prepare(
      'INSERT INTO task_fields (task_id, position, key, value) VALUES (?, ?, ?, ?)',
    );
    const insertBlock = this.db.prepare(
      'INSERT INTO task_blocks (task_id, position, title, body) VALUES (?, ?, ?, ?)',
    );
    const insertSubtask = this.db.prepare(
      `INSERT INTO subtasks (task_id, position, id, title, status, info, detail)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertFeedback = this.db.prepare(
      `INSERT INTO feedbacks (target_type, target_id, at, "by", result, note, resolved, resolved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const now = formatNow();

    this.db.exec('BEGIN');
    try {
      this.db.exec('DELETE FROM feedbacks; DELETE FROM subtasks; DELETE FROM task_blocks; DELETE FROM task_fields; DELETE FROM tasks;');
      for (const task of rows) {
        insertTask.run(
          String(task.id),
          Number(task.seq),
          String(task.title ?? ''),
          String(task.column ?? 'todo'),
          String(task.owner ?? ''),
          String(task.ownerShort ?? ''),
          task.latestDate ? String(task.latestDate) : null,
          task.archived ? 1 : 0,
          task.archivedAt ? String(task.archivedAt) : null,
          String(task.createdAt || now),
          String(task.updatedAt || now),
        );
        (task.fields || []).forEach((field, index) => {
          insertField.run(String(task.id), index, String(field.key ?? ''), String(field.value ?? ''));
        });
        (task.blocks || []).forEach((block, index) => {
          insertBlock.run(String(task.id), index, String(block.title ?? ''), String(block.body ?? ''));
        });
        (task.subtasks || []).forEach((subtask, index) => {
          insertSubtask.run(
            String(task.id),
            index,
            String(subtask.id),
            String(subtask.title ?? ''),
            String(subtask.status ?? ''),
            String(subtask.info ?? ''),
            String(subtask.detail ?? ''),
          );
          (subtask.feedbacks || []).forEach(feedback => {
            insertFeedback.run(
              'subtask',
              String(subtask.id),
              String(feedback.at ?? ''),
              String(feedback.by ?? ''),
              String(feedback.result ?? ''),
              String(feedback.note ?? ''),
              feedback.resolved ? 1 : 0,
              feedback.resolvedAt ? String(feedback.resolvedAt) : null,
            );
          });
        });
        (task.feedbacks || []).forEach(feedback => {
          insertFeedback.run(
            'task',
            String(task.id),
            String(feedback.at ?? ''),
            String(feedback.by ?? ''),
            String(feedback.result ?? ''),
            String(feedback.note ?? ''),
            feedback.resolved ? 1 : 0,
            feedback.resolvedAt ? String(feedback.resolvedAt) : null,
          );
        });
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  close() {
    try {
      this.db.close();
    } catch {
      /* 已关闭 */
    }
  }
}
