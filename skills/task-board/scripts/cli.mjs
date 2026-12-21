#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(SCRIPT_DIR, '..');
const TEMPLATE_PATH = path.join(SKILL_DIR, 'templates', 'task-board-rule.md');
const CONFIG_DIR = path.resolve(process.env.TASK_BOARD_HOME || path.join(os.homedir(), '.task-board'));
const CONFIG_FILE = process.env.TASK_BOARD_CONFIG
  ? path.resolve(process.env.TASK_BOARD_CONFIG)
  : path.join(CONFIG_DIR, 'config.json');
const PROJECT_CONFIG_DIR = '.task-board';
const PROJECT_CONFIG_FILE = 'config.json';

function readVersion() {
  for (const candidate of [
    path.resolve(SKILL_DIR, '..', '..', 'package.json'),
    path.resolve(SKILL_DIR, 'package.json'),
  ]) {
    try {
      const pkg = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      if (pkg.version) return String(pkg.version);
    } catch {
      /* 忽略缺失的 package.json */
    }
  }
  return '2.0.0';
}

function rel(filePath) {
  const relative = path.relative(process.cwd(), filePath);
  if (!relative) return '.';
  if (relative.startsWith('..') || path.isAbsolute(relative)) return filePath;
  return relative;
}

function detectProjectDir(cwd = process.cwd()) {
  const start = path.resolve(cwd);
  const home = path.resolve(os.homedir());
  let dir = start;
  while (true) {
    if (
      dir !== home &&
      (fs.existsSync(path.join(dir, '.git')) ||
        fs.existsSync(path.join(dir, '.codebuddy')) ||
        fs.existsSync(path.join(dir, '.task-board')) ||
        fs.existsSync(path.join(dir, 'package.json')) ||
        fs.existsSync(path.join(dir, 'AGENT.md')) ||
        fs.existsSync(path.join(dir, 'AGENTS.md')))
    ) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir || dir === home) return start;
    dir = parent;
  }
}

function normalizeBaseUrl(url) {
  let value = String(url ?? '').trim().replace(/\/+$/, '');
  if (!value) return '';
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  return value;
}

function maskToken(token) {
  const value = String(token ?? '');
  if (value.length <= 10) return value ? '********' : '(空)';
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function readLegacyConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return { version: 1, projects: {} };
  try {
    const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('配置文件顶层必须是对象');
    }
    if (!parsed.projects || typeof parsed.projects !== 'object') parsed.projects = {};
    return parsed;
  } catch (error) {
    throw new Error(`读取配置失败（${CONFIG_FILE}）：${error.message}`);
  }
}

function writeLegacyConfig(config) {
  fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true, mode: 0o700 });
  fs.writeFileSync(CONFIG_FILE, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
  try {
    fs.chmodSync(CONFIG_FILE, 0o600);
  } catch {
    /* 部分文件系统不支持 chmod */
  }
}

function projectConfigPath(projectDir) {
  if (process.env.TASK_BOARD_CONFIG) return path.resolve(process.env.TASK_BOARD_CONFIG);
  if (isInsideDir(projectDir, SKILL_DIR)) return path.join(SKILL_DIR, PROJECT_CONFIG_FILE);
  return path.join(projectDir, PROJECT_CONFIG_DIR, PROJECT_CONFIG_FILE);
}

function isInsideDir(parent, child) {
  const relative = path.relative(parent, child);
  return Boolean(relative) && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function legacyProjectConfigPath(projectDir) {
  if (process.env.TASK_BOARD_CONFIG) return '';
  const legacy = path.join(projectDir, PROJECT_CONFIG_DIR, PROJECT_CONFIG_FILE);
  return legacy !== projectConfigPath(projectDir) ? legacy : '';
}

function readConfigFile(file) {
  if (!file || !fs.existsSync(file)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('配置文件顶层必须是对象');
    }
    if (parsed.url || parsed.token) {
      return { url: String(parsed.url || ''), token: String(parsed.token || '') };
    }
    return {};
  } catch (error) {
    throw new Error(`读取项目配置失败（${file}）：${error.message}`);
  }
}

function readProjectConfig(projectDir) {
  const primary = projectConfigPath(projectDir);
  const primaryConfig = readConfigFile(primary);
  if (primaryConfig.url || primaryConfig.token) return { ...primaryConfig, file: primary };
  const legacy = legacyProjectConfigPath(projectDir);
  if (legacy) {
    const legacyConfig = readConfigFile(legacy);
    if (legacyConfig.url || legacyConfig.token) return { ...legacyConfig, file: legacy };
  }
  return {};
}

function ensureProjectGitignore(configFile) {
  const dir = path.dirname(configFile);
  const isSkillConfig = dir === SKILL_DIR;
  if (!isSkillConfig && path.basename(dir) !== PROJECT_CONFIG_DIR) return '';
  const ignoreFile = path.join(dir, '.gitignore');
  let existing = fs.existsSync(ignoreFile) ? fs.readFileSync(ignoreFile, 'utf8') : '';
  const entries = existing.split(/\r?\n/).map(line => line.trim());
  if (!entries.includes(PROJECT_CONFIG_FILE)) {
    if (existing && !existing.endsWith('\n')) existing += '\n';
    fs.writeFileSync(ignoreFile, `${existing}${PROJECT_CONFIG_FILE}\n`, 'utf8');
  }
  return ignoreFile;
}

function writeProjectConfig(projectDir, { url, token }) {
  const file = projectConfigPath(projectDir);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, `${JSON.stringify({ url, token }, null, 2)}\n`, { mode: 0o600 });
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* 部分文件系统不支持 chmod */
  }
  if (!process.env.TASK_BOARD_CONFIG) ensureProjectGitignore(file);
  return file;
}

function removeLegacyProjectConfig(projectDir) {
  if (process.env.TASK_BOARD_CONFIG) return;
  const legacy = path.join(projectDir, PROJECT_CONFIG_DIR, PROJECT_CONFIG_FILE);
  if (legacy === projectConfigPath(projectDir)) return;
  const dir = path.dirname(legacy);
  if (!fs.existsSync(dir)) return;
  if (fs.existsSync(legacy)) fs.rmSync(legacy, { force: true });
  const ignoreFile = path.join(dir, '.gitignore');
  try {
    if (fs.existsSync(ignoreFile) && fs.readFileSync(ignoreFile, 'utf8').trim() === PROJECT_CONFIG_FILE) {
      fs.rmSync(ignoreFile, { force: true });
    }
    if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
  } catch {
    /* 目录非空或无法删除时保留 */
  }
}

function clearProjectConfig(projectDir) {
  const file = projectConfigPath(projectDir);
  if (fs.existsSync(file)) fs.rmSync(file, { force: true });
  removeLegacyProjectConfig(projectDir);
  return file;
}

function resolveEffectiveConfig(projectDir) {
  const local = readProjectConfig(projectDir);
  const legacy = readLegacyConfig();
  const entry = (legacy.projects && legacy.projects[projectDir]) || {};
  const fallback = legacy.default || {};
  return {
    local,
    entry,
    fallback,
    url: local.url || entry.url || fallback.url || '',
    token: local.token || entry.token || fallback.token || '',
  };
}

function projectDirOf(args) {
  return args.project ? path.resolve(args.project) : detectProjectDir(process.cwd());
}

function resolveConnection(args) {
  const projectDir = projectDirOf(args);
  const effective = resolveEffectiveConfig(projectDir);
  const url = args.url || process.env.TASK_BOARD_URL || effective.url;
  const token = args.token || process.env.TASK_BOARD_TOKEN || effective.token;
  if (!url || !token) {
    throw new Error(
      '未配置任务板服务：请设置环境变量 TASK_BOARD_URL / TASK_BOARD_TOKEN，或执行 task-board config --url <服务地址> --token <令牌>',
    );
  }
  return {
    url: normalizeBaseUrl(url),
    token: String(token),
    projectDir,
  };
}

async function apiRequest(conn, method, apiPath, body) {
  const headers = { Authorization: `Bearer ${conn.token}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(`${conn.url}${apiPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    const reason = error?.cause?.message || error?.message || '网络错误';
    throw new Error(`无法连接任务板服务 ${conn.url}：${reason}`);
  }
  const text = await response.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`服务端返回非 JSON（HTTP ${response.status}）`);
  }
  if (!response.ok || json.ok === false) {
    const error = new Error(json.error || `请求失败（HTTP ${response.status}）`);
    error.status = response.status;
    throw error;
  }
  return json;
}

function parseArgs(argv) {
  const args = { _: [], fields: [], removeFields: [] };
  const take = (index, flag) => {
    const value = argv[index];
    if (value === undefined) throw new Error(`参数 ${flag} 缺少值`);
    return value;
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--help' || token === '-h') args.help = true;
    else if (token === '--version' || token === '-v') args.version = true;
    else if (token === '--force' || token === '-f') args.force = true;
    else if (token === '--keep-column' || token === '-k') args.keepColumn = true;
    else if (token === '--verified') args.verified = true;
    else if (token === '--archived') args.archived = true;
    else if (token === '--all') args.all = true;
    else if (token === '--json') args.json = true;
    else if (token === '--global') args.global = true;
    else if (token === '--no-verify') args.noVerify = true;
    else if (token === '--clear') args.clear = true;
    else if (token === '--url') args.url = take(++i, token);
    else if (token === '--token') args.token = take(++i, token);
    else if (token === '--file') args.file = take(++i, token);
    else if (token === '--project') args.project = take(++i, token);
    else if (token === '--input' || token === '-i') args.input = take(++i, token);
    else if (token === '--title') args.title = take(++i, token);
    else if (token === '--column' || token === '-c') args.column = take(++i, token);
    else if (token === '--id') args.id = take(++i, token);
    else if (token === '--sub-id') args.subId = take(++i, token);
    else if (token === '--owner') args.owner = take(++i, token);
    else if (token === '--source') args.source = take(++i, token);
    else if (token === '--accept') args.accept = take(++i, token);
    else if (token === '--status') args.status = take(++i, token);
    else if (token === '--field') args.fields.push(take(++i, token));
    else if (token === '--remove-field') args.removeFields.push(take(++i, token));
    else if (token === '--body') args.body = take(++i, token);
    else if (token === '--body-file') args.bodyFile = take(++i, token);
    else if (token === '--info') args.info = take(++i, token);
    else if (token === '--info-file') args.infoFile = take(++i, token);
    else if (token === '--detail') args.detail = take(++i, token);
    else if (token === '--detail-file') args.detailFile = take(++i, token);
    else if (token === '--result') args.result = take(++i, token);
    else if (token === '--note') args.note = take(++i, token);
    else if (token === '--note-file') args.noteFile = take(++i, token);
    else if (token === '--by') args.by = take(++i, token);
    else if (token.startsWith('-')) throw new Error(`未知参数：${token}`);
    else args._.push(token);
  }
  return args;
}

function readContent(inlineValue, filePath) {
  if (filePath) return fs.readFileSync(path.resolve(filePath), 'utf8').trim();
  if (inlineValue === undefined) return undefined;
  return String(inlineValue);
}

function parseFieldSpec(spec) {
  const index = String(spec).indexOf('=');
  if (index <= 0) throw new Error(`--field 需要 key=value 形式：${spec}`);
  const key = String(spec).slice(0, index).trim();
  let value = String(spec).slice(index + 1);
  if (value.startsWith('@')) {
    value = fs.readFileSync(path.resolve(value.slice(1)), 'utf8').trim();
  }
  if (!key) throw new Error(`--field 缺少字段名：${spec}`);
  return { key, value };
}

function printStateSummary(state) {
  for (const column of state.columns || []) {
    const list = (state.tasks || []).filter(task => !task.archived && task.column === column.key);
    console.log(`  ${column.label}(${list.length}): ${list.map(task => task.id).join(', ') || '-'}`);
  }
  const archived = (state.tasks || []).filter(task => task.archived).length;
  const subtasks = (state.tasks || []).reduce(
    (sum, task) => sum + (task.subtasks || []).length,
    0,
  );
  console.log(`  已归档: ${archived} · 子任务: ${subtasks}`);
}

function columnLabelOf(state, columnKey) {
  const column = (state.columns || []).find(item => item.key === columnKey);
  return column ? column.label : columnKey;
}

async function saveConnection(args, projectDir) {
  const url = normalizeBaseUrl(args.url);
  const token = String(args.token || '').trim();
  if (!url || !token) throw new Error('config 需要同时提供 --url 与 --token');
  let verifiedProject = '';
  if (!args.noVerify) {
    try {
      const state = await apiRequest({ url, token }, 'GET', '/api/state');
      verifiedProject = `，已验证项目：${state.project.name}（${state.project.key}）`;
    } catch (error) {
      if (error.status === 401) throw new Error('令牌无效或已失效，配置未保存');
      console.error(`[task-board] 警告：验证服务失败，配置仍会保存：${error.message}`);
    }
  }
  let configFile;
  if (args.global) {
    const config = readLegacyConfig();
    config.default = { url, token };
    writeLegacyConfig(config);
    configFile = CONFIG_FILE;
    console.log(`[task-board] 已保存全局默认配置${verifiedProject}`);
  } else {
    configFile = writeProjectConfig(projectDir, { url, token });
    console.log(`[task-board] 已保存项目配置（项目 ${projectDir}）${verifiedProject}`);
  }
  console.log(`  服务地址：${url}`);
  console.log(`  令牌：${maskToken(token)}`);
  console.log(`  配置文件：${rel(configFile)}`);
  if (!args.global && !process.env.TASK_BOARD_CONFIG) {
    console.log(`  令牌已通过 ${rel(path.join(path.dirname(configFile), '.gitignore'))} 忽略，不会提交到仓库`);
  }
}

async function cmdConfig(args) {
  const projectDir = projectDirOf(args);
  if (args.clear) {
    if (args.global) {
      const config = readLegacyConfig();
      delete config.default;
      writeLegacyConfig(config);
      console.log('[task-board] 已清除全局默认配置');
    } else {
      clearProjectConfig(projectDir);
      console.log(`[task-board] 已清除项目配置：${projectDir}`);
    }
    return;
  }
  if (!args.url && !args.token) {
    const effective = resolveEffectiveConfig(projectDir);
    const defaultFile = projectConfigPath(projectDir);
    const localFile = effective.local.file || defaultFile;
    const localExists = Boolean(effective.local.url || effective.local.token);
    const url = process.env.TASK_BOARD_URL || effective.url || '';
    const token = process.env.TASK_BOARD_TOKEN || effective.token || '';
    const urlSource = process.env.TASK_BOARD_URL
      ? '（来自环境变量 TASK_BOARD_URL）'
      : effective.local.url
        ? '（来自项目配置）'
        : effective.entry.url
          ? '（来自用户级旧配置）'
          : effective.fallback.url
            ? '（来自全局默认配置）'
            : '';
    const tokenSource = process.env.TASK_BOARD_TOKEN
      ? '（来自环境变量 TASK_BOARD_TOKEN）'
      : effective.local.token
        ? '（来自项目配置）'
        : effective.entry.token
          ? '（来自用户级旧配置）'
          : effective.fallback.token
            ? '（来自全局默认配置）'
            : '';
    console.log(`项目目录：${projectDir}`);
    console.log(`服务地址：${url || '(未配置)'}${urlSource}`);
    console.log(`令牌：${token ? maskToken(token) : '(未配置)'}${tokenSource}`);
    console.log(`项目配置文件：${rel(localFile)}${localExists ? '' : '（尚未创建）'}`);
    return;
  }
  if (!args.url || !args.token) throw new Error('config 需要同时提供 --url 与 --token（或使用 --clear）');
  await saveConnection(args, projectDir);
}

async function cmdAdd(args) {
  if (!args.title || !String(args.title).trim()) {
    throw new Error('add 需要 --title "<任务标题>"');
  }
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'POST', '/api/tasks', {
    title: args.title,
    source: args.source,
    accept: args.accept,
    owner: args.owner,
    column: args.column,
    status: args.status,
    id: args.id,
  });
  console.log(`[task-board] 已新增 ${state.taskId} → 项目 ${state.project.name}`);
  printStateSummary(state);
}

async function cmdMove(args) {
  const [, id, column] = args._;
  if (!id || !column) {
    throw new Error('用法：task-board move <ID> <column> [--owner "<负责人>"] [--status "<状态>"] [--by "人工"]');
  }
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'POST', `/api/tasks/${encodeURIComponent(id)}/move`, {
    column,
    owner: args.owner,
    status: args.status,
    by: args.by,
    keepColumn: args.keepColumn === true,
  });
  console.log(`[task-board] 已更新 ${id} → ${columnLabelOf(state, column)}`);
  printStateSummary(state);
}

async function cmdUpdate(args) {
  const [, id] = args._;
  if (!id) {
    throw new Error('用法：task-board update <ID> [--title "..."] [--owner "..."] [--status "..."] [--field "key=value"]...');
  }
  const patch = {};
  if (args.title !== undefined) patch.title = args.title;
  if (args.owner !== undefined) patch.owner = args.owner;
  if (args.status !== undefined) patch.status = args.status;
  if (args.fields.length) patch.fields = args.fields.map(parseFieldSpec);
  if (args.removeFields.length) patch.removeFields = args.removeFields;
  if (!Object.keys(patch).length) {
    throw new Error('update 至少需要 --title / --owner / --status / --field / --remove-field 之一');
  }
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'PATCH', `/api/tasks/${encodeURIComponent(id)}`, patch);
  console.log(`[task-board] 已更新 ${id} 任务详情`);
  printStateSummary(state);
}

async function cmdBlock(args) {
  const [, id] = args._;
  const title = args.title !== undefined ? String(args.title).trim() : '';
  if (!id || !title) {
    throw new Error('用法：task-board block <ID> --title "<块标题>" (--body "<Markdown>" | --body-file <路径>)');
  }
  const body = readContent(args.body, args.bodyFile);
  if (body === undefined) throw new Error('block 需要 --body "<Markdown>" 或 --body-file <路径>');
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'PATCH', `/api/tasks/${encodeURIComponent(id)}`, {
    block: { title, body },
  });
  console.log(`[task-board] 已更新 ${id} 附加块「${title}」`);
  printStateSummary(state);
}

async function cmdSubtask(args) {
  const action = args._[1];
  const id = args._[2];
  if (!action || !id) {
    throw new Error('用法：task-board subtask add <TASK_ID> --title "..." | subtask update <SUBTASK_ID> ... | subtask remove <SUBTASK_ID>');
  }
  const conn = resolveConnection(args);
  if (action === 'add') {
    if (!args.title || !String(args.title).trim()) {
      throw new Error('subtask add 需要 --title "<子任务标题>"');
    }
    const info = readContent(args.info, args.infoFile);
    const detail = readContent(args.detail, args.detailFile);
    const state = await apiRequest(conn, 'POST', `/api/tasks/${encodeURIComponent(id)}/subtasks`, {
      title: args.title,
      status: args.status,
      info: info || '',
      detail: detail || '',
      subId: args.subId,
    });
    console.log(`[task-board] 已为 ${id} 新增子任务 ${state.subtaskId}`);
    printStateSummary(state);
    return;
  }
  if (action === 'update') {
    const patch = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.status !== undefined) patch.status = args.status;
    const info = readContent(args.info, args.infoFile);
    if (info !== undefined) patch.info = info;
    const detail = readContent(args.detail, args.detailFile);
    if (detail !== undefined) patch.detail = detail;
    if (!Object.keys(patch).length) {
      throw new Error('subtask update 至少需要 --title / --status / --info / --detail 之一');
    }
    const state = await apiRequest(conn, 'PATCH', `/api/subtasks/${encodeURIComponent(id)}`, patch);
    console.log(`[task-board] 已更新子任务 ${id}`);
    printStateSummary(state);
    return;
  }
  if (action === 'remove') {
    const state = await apiRequest(conn, 'DELETE', `/api/subtasks/${encodeURIComponent(id)}`);
    console.log(`[task-board] 已移除子任务 ${id}`);
    printStateSummary(state);
    return;
  }
  throw new Error(`未知 subtask 动作：${action}（可选 add / update / remove）`);
}

async function cmdFeedback(args) {
  const [, id] = args._;
  if (!id) {
    throw new Error('用法：task-board feedback <任务或子任务编号> --result pass|reject|bug [--note "<说明>"] [--by "人工"]');
  }
  const result = String(args.result ?? '');
  if (!['pass', 'reject', 'bug'].includes(result)) {
    throw new Error('feedback 需要 --result pass|reject|bug');
  }
  const note = (readContent(args.note, args.noteFile) || '').trim();
  if (result !== 'pass' && !note) {
    throw new Error('反馈 BUG 或验收不通过时必须提供 --note "<说明>"');
  }
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'POST', '/api/feedback', {
    targetId: id,
    result,
    note,
    by: args.by,
    keepColumn: args.keepColumn === true,
  });
  console.log(
    `[task-board] 已记录 ${id} 的人工反馈（${result}${state.reopened ? '，任务退回进行中' : ''}）`,
  );
  printStateSummary(state);
}

async function cmdArchive(args) {
  const ids = args._.slice(1);
  const conn = resolveConnection(args);
  if (args.verified) {
    const state = await apiRequest(conn, 'POST', '/api/archive', { verifiedOnly: true });
    const archivedIds = state.archivedIds || [];
    console.log(
      archivedIds.length
        ? `[task-board] 已归档测试通过任务：${archivedIds.join(', ')}`
        : '[task-board] 没有需要归档的测试通过任务',
    );
    printStateSummary(state);
    return;
  }
  if (!ids.length) throw new Error('用法：task-board archive <ID>... 或 task-board archive --verified');
  let lastState = null;
  for (const id of ids) {
    lastState = await apiRequest(conn, 'POST', `/api/tasks/${encodeURIComponent(id)}/archive`, {});
    console.log(`[task-board] 已归档 ${id}`);
  }
  if (lastState) printStateSummary(lastState);
}

async function cmdUnarchive(args) {
  const [, id] = args._;
  if (!id) throw new Error('用法：task-board unarchive <ID>');
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'POST', `/api/tasks/${encodeURIComponent(id)}/unarchive`, {});
  console.log(`[task-board] 已恢复 ${id}`);
  printStateSummary(state);
}

async function cmdList(args) {
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'GET', '/api/state');
  let list = state.tasks || [];
  if (args.archived) list = list.filter(task => task.archived);
  else if (!args.all) list = list.filter(task => !task.archived);
  if (args.json) {
    console.log(JSON.stringify(list, null, 2));
    return;
  }
  const scope = args.archived ? '已归档' : args.all ? '全部' : '未归档';
  console.log(
    `项目：${state.project.name}（${state.project.key}）· ${list.length} 项（${scope}）· 按倒序`,
  );
  for (const task of list) {
    const columnLabel = columnLabelOf(state, task.column);
    console.log(
      `${task.id}\t[${columnLabel}]\t${task.title}${task.owner ? ` · ${task.owner}` : ''}${task.archived ? ' · 已归档' : ''}`,
    );
  }
}

async function cmdShow(args) {
  const [, id] = args._;
  if (!id) throw new Error('用法：task-board show <任务或子任务编号>');
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'GET', '/api/state');
  const task = (state.tasks || []).find(item => item.id === id);
  if (task) {
    console.log(JSON.stringify(task, null, 2));
    return;
  }
  for (const item of state.tasks || []) {
    const subtask = (item.subtasks || []).find(entry => entry.id === id);
    if (subtask) {
      console.log(JSON.stringify({ taskId: item.id, ...subtask }, null, 2));
      return;
    }
  }
  throw new Error(`任务或子任务编号不存在：${id}`);
}

async function cmdImport(args) {
  const input = path.resolve(args.input || 'tasks.json');
  if (!fs.existsSync(input)) throw new Error(`导入文件不存在：${rel(input)}`);
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(input, 'utf8'));
  } catch (error) {
    throw new Error(`读取导入文件失败（${rel(input)}）：${error.message}`);
  }
  const conn = resolveConnection(args);
  const state = await apiRequest(conn, 'POST', '/api/import', {
    data: raw,
    force: args.force === true,
  });
  console.log(
    `[task-board] 已导入 ${state.importedCount} 条任务到项目 ${state.project.name}（${state.project.key}）`,
  );
  printStateSummary(state);
}

function cliInvocation() {
  const explicit = String(process.env.TASK_BOARD_CLI || '').trim();
  if (explicit) return explicit;
  const scriptPath = fileURLToPath(import.meta.url);
  const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
  const invokedDirectly = entry && path.resolve(entry) === path.resolve(scriptPath);
  if (!invokedDirectly) return 'npx task-board';
  const display = rel(scriptPath);
  if (/[\s"']/.test(display)) return `node "${display.replace(/"/g, '\\"')}"`;
  return `node ${display}`;
}

function buildAgentBlock(projectDir = detectProjectDir(process.cwd())) {
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8').trim();
  let boardUrl = '';
  try {
    const effective = resolveEffectiveConfig(projectDir);
    boardUrl = process.env.TASK_BOARD_URL || effective.url || '';
  } catch {
    boardUrl = process.env.TASK_BOARD_URL || '';
  }
  return template
    .replace(
      /\{\{BOARD_URL\}\}/g,
      boardUrl ? normalizeBaseUrl(boardUrl) : '（未配置：运行客户端 config --url <服务地址> --token <令牌>）',
    )
    .replace(/\{\{CLI\}\}/g, cliInvocation());
}

function resolveAgentFile(args) {
  if (args.file) return path.resolve(args.file);
  const root = projectDirOf(args);
  for (const name of ['AGENT.md', 'AGENTS.md']) {
    const candidate = path.join(root, name);
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.join(root, 'AGENT.md');
}

function upsertAgentRule(targetFile, projectDir) {
  const block = `<!-- task-board:start -->\n${buildAgentBlock(projectDir)}\n<!-- task-board:end -->`;
  const existed = fs.existsSync(targetFile);
  let content = existed ? fs.readFileSync(targetFile, 'utf8') : '';
  const markerRe = /<!--\s*task-board:start\s*-->[\s\S]*?<!--\s*task-board:end\s*-->/;
  let action;
  if (markerRe.test(content)) {
    content = content.replace(markerRe, block);
    action = '更新';
  } else if (existed) {
    content = `${content.replace(/\s+$/, '')}\n\n${block}\n`;
    action = '追加';
  } else {
    content = `# AGENT.md\n\n${block}\n`;
    action = '创建';
  }
  fs.mkdirSync(path.dirname(targetFile), { recursive: true });
  fs.writeFileSync(targetFile, content, 'utf8');
  return { action, file: targetFile };
}

async function cmdInject(args) {
  const target = resolveAgentFile(args);
  const result = upsertAgentRule(target, projectDirOf(args));
  console.log(`[task-board] 已${result.action} AGENT 规则 → ${rel(result.file)}`);
}

async function cmdInit(args) {
  const projectDir = projectDirOf(args);
  if (args.url || args.token) {
    if (!args.url || !args.token) throw new Error('init 配置服务需要同时提供 --url 与 --token');
    await saveConnection(args, projectDir);
  }
  const result = upsertAgentRule(resolveAgentFile(args), projectDir);
  console.log(`[task-board] 已${result.action} AGENT 规则 → ${rel(result.file)}`);
  try {
    const conn = resolveConnection(args);
    const state = await apiRequest(conn, 'GET', '/api/state');
    console.log(
      `[task-board] 服务连接正常，项目：${state.project.name}（${state.project.key}），看板地址：${conn.url}`,
    );
  } catch (error) {
    console.log(`[task-board] 提示：${error.message}`);
    console.log('  完成配置后可运行：npx task-board config --url <服务地址> --token <令牌>');
  }
}

function printHelp() {
  console.log(`task-board <命令> [参数]

远程任务板客户端：所有任务操作通过 HTTP API 读写服务端 SQLite，无需本地常驻服务。

配置：
  config [--url <服务地址> --token <令牌>] [--global] [--no-verify] [--clear]
      查看当前配置，或保存当前项目的服务地址与令牌（项目内 Skill 安装时直接写入
      .codebuddy/skills/task-board/config.json 并自动 .gitignore；全局安装 Skill 时
      写入项目 .task-board/config.json；权限 600）
      加 --global 保存为用户级默认配置（~/.task-board/config.json）
      也可用环境变量 TASK_BOARD_URL / TASK_BOARD_TOKEN
  init [--url <服务地址> --token <令牌>] [--file AGENT.md]
      配置（可选）+ 向项目 AGENT.md 幂等注入任务看板工作流规则
  inject [--file AGENT.md]
      仅向 AGENT.md / AGENTS.md 注入工作流规则（重复执行只替换标记块）

任务：
  add             录入新任务（默认 todo 列，自动生成 T-NNN）
                  --title "<标题>" [--column todo|doing|done|verified] [--source "<来源>"]
                  [--accept "<验收标准>"] [--owner "<负责人>"] [--id T-NNN]
  move            流转任务列
                  move <ID> <column> [--owner "<负责人>"] [--status "<状态>"] [--by "人工"]
  update          更新任务标题/负责人/状态/详情字段
                  update <ID> [--title "..."] [--owner "..."] [--status "..."]
                  [--field "key=value"]... [--remove-field "key"]...
                  （--field 值以 @ 开头时读取文件内容）
  block           新增或更新附加块（如需求规格）
                  block <ID> --title "<块标题>" (--body "<Markdown>" | --body-file <路径>)
  subtask         维护子任务
                  subtask add <TASK_ID> --title "<标题>" [--sub-id T-001-1] [--status "<状态>"]
                    [--info "..."] [--info-file <路径>] [--detail "..."] [--detail-file <路径>]
                  subtask update <SUBTASK_ID> [--title] [--status] [--info/--info-file] [--detail/--detail-file]
                  subtask remove <SUBTASK_ID>
  feedback        记录人工反馈（任务或子任务编号）
                  feedback <ID> --result pass|reject|bug [--note "<说明>"] [--by "人工"] [--keep-column]
  archive         归档测试通过（verified 列）的任务
                  archive <ID>... 或 archive --verified
  unarchive       恢复已归档任务
                  unarchive <ID>
  list            查看任务列表（按倒序）
                  [--archived | --all] [--json]
  show            查看任务或子任务详情 JSON
                  show <ID>
  import          把旧的 tasks.json 导入当前项目（幂等保护，--force 覆盖）
                  [--input tasks.json] [--force]

通用参数：
  --project <目录>   指定项目目录（默认自动识别当前项目根目录）
  --url <地址>       临时覆盖服务地址
  --token <令牌>     临时覆盖令牌
  --help, -h         查看帮助
  --version, -v      查看版本

示例：
  npx task-board config --url https://tasks.example.com --token tb_xxx
  npx task-board init
  npx task-board add --title "新增登录接口" --source "用户口述" --accept "接口返回 200"
  npx task-board move T-001 doing --owner "主 Agent"
  npx task-board update T-001 --field "测试证据=单测通过"
  npx task-board subtask add T-001 --title "新增接口" --status "待开发"
  npx task-board feedback T-001 --result bug --note "点击提交无响应" --by "人工"
  npx task-board archive T-001
  npx task-board list`);
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.version) {
    console.log(readVersion());
    return;
  }
  const command = args._[0];
  if (args.help || !command) {
    printHelp();
    return;
  }
  const handlers = {
    config: cmdConfig,
    init: cmdInit,
    inject: cmdInject,
    add: cmdAdd,
    move: cmdMove,
    update: cmdUpdate,
    block: cmdBlock,
    subtask: cmdSubtask,
    feedback: cmdFeedback,
    archive: cmdArchive,
    unarchive: cmdUnarchive,
    list: cmdList,
    show: cmdShow,
    import: cmdImport,
    help: async () => printHelp(),
  };
  const handler = handlers[command];
  if (!handler) throw new Error(`未知命令：${command}（运行 task-board --help 查看用法）`);
  await handler(args);
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  (() => {
    try {
      return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
    } catch {
      return false;
    }
  })();

if (isDirectRun) {
  main().catch(error => {
    console.error(`[task-board] ${error.message}`);
    process.exitCode = 1;
  });
}
