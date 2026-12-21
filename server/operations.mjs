import { DEFAULT_COLUMNS, formatNow, todayStamp } from './store.mjs';

export const FEEDBACK_LABELS = { pass: '人工验收通过', reject: '验收不通过', bug: '反馈 BUG' };

const DONE_LIKE_STATUS = /已完成|已验证|验证通过|测试通过/;

function deriveOwnerShort(owner) {
  return String(owner ?? '')
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function findColumn(data, column) {
  const key = String(column ?? '').trim();
  const columnDef = (data.columns || DEFAULT_COLUMNS).find(item => item.key === key);
  if (!columnDef) {
    const options = (data.columns || DEFAULT_COLUMNS).map(item => item.key).join(' / ');
    throw new Error(`未知列：${key || '(空)'}（可选：${options}）`);
  }
  return columnDef;
}

function findTask(data, id) {
  const task = data.tasks.find(item => item.id === id);
  if (!task) throw new Error(`任务编号不存在：${id}`);
  return task;
}

function findSubtask(data, id) {
  for (const task of data.tasks) {
    const subtask = (task.subtasks || []).find(item => item.id === id);
    if (subtask) return { task, subtask };
  }
  throw new Error(`子任务编号不存在：${id}`);
}

function resolveFeedbackTarget(data, id) {
  const task = data.tasks.find(item => item.id === id);
  if (task) return { task, subtask: null };
  for (const item of data.tasks) {
    const subtask = (item.subtasks || []).find(subtaskItem => subtaskItem.id === id);
    if (subtask) return { task: item, subtask };
  }
  throw new Error(`任务或子任务编号不存在：${id}`);
}

function nextTaskId(tasks) {
  const numbers = tasks
    .map(task => /^T-(\d+)$/.exec(String(task.id ?? '')))
    .filter(Boolean)
    .map(match => Number(match[1]));
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
  return `T-${String(next).padStart(3, '0')}`;
}

function nextSubtaskId(data, task) {
  const used = new Set();
  for (const item of data.tasks) {
    for (const subtask of item.subtasks || []) used.add(subtask.id);
  }
  let index = (task.subtasks || []).length + 1;
  while (used.has(`${task.id}-${index}`)) index++;
  return `${task.id}-${index}`;
}

function upsertField(task, key, value) {
  if (!Array.isArray(task.fields)) task.fields = [];
  const existing = task.fields.find(field => field.key === key);
  if (existing) existing.value = value;
  else task.fields.push({ key, value });
}

function appendTrace(task, entry) {
  const trace = (task.fields || []).find(field => String(field.key).startsWith('状态轨迹'));
  if (trace) trace.value = `${trace.value || ''}${trace.value ? ' → ' : ''}${entry}`;
  else upsertField(task, '状态轨迹', entry);
}

function markUnresolvedFeedbacksResolved(owner, now) {
  for (const feedback of owner.feedbacks || []) {
    if (!feedback.resolved) {
      feedback.resolved = true;
      feedback.resolvedAt = now;
    }
  }
}

function normalizeFeedbackList(list) {
  if (!Array.isArray(list)) return [];
  return list.map(feedback => {
    const item = {
      at: String(feedback.at ?? ''),
      by: String(feedback.by ?? ''),
      result: String(feedback.result ?? ''),
      note: String(feedback.note ?? ''),
      resolved: feedback.resolved === true,
    };
    if (feedback.resolvedAt) item.resolvedAt = String(feedback.resolvedAt);
    return item;
  });
}

function normalizeImportTask(task, index, usedIds) {
  const title = String(task.title ?? '').trim();
  if (!title) throw new Error(`第 ${index + 1} 条任务缺少标题`);
  let id = String(task.id ?? '').trim();
  if (!id) {
    let next = usedIds.size + 1;
    id = `T-${String(next).padStart(3, '0')}`;
    while (usedIds.has(id)) {
      next++;
      id = `T-${String(next).padStart(3, '0')}`;
    }
  }
  if (usedIds.has(id)) throw new Error(`任务编号重复：${id}`);
  usedIds.add(id);
  const now = formatNow();
  const owner = String(task.owner ?? '');
  const column = String(task.column ?? 'todo');
  return {
    id,
    seq: Number.isFinite(Number(task.seq)) ? Number(task.seq) : index + 1,
    title,
    column: DEFAULT_COLUMNS.some(item => item.key === column) ? column : 'todo',
    owner,
    ownerShort: String(task.ownerShort ?? deriveOwnerShort(owner)),
    latestDate: task.latestDate ? String(task.latestDate) : null,
    archived: task.archived === true,
    archivedAt: task.archivedAt ? String(task.archivedAt) : null,
    createdAt: String(task.createdAt || task.latestDate || now),
    updatedAt: String(task.updatedAt || now),
    fields: (Array.isArray(task.fields) ? task.fields : []).map(field => ({
      key: String(field.key ?? ''),
      value: String(field.value ?? ''),
    })),
    blocks: (Array.isArray(task.blocks) ? task.blocks : []).map(block => ({
      title: String(block.title ?? ''),
      body: String(block.body ?? ''),
    })),
    subtasks: (Array.isArray(task.subtasks) ? task.subtasks : []).map(subtask => ({
      id: String(subtask.id ?? ''),
      title: String(subtask.title ?? ''),
      status: String(subtask.status ?? ''),
      info: String(subtask.info ?? ''),
      detail: String(subtask.detail ?? ''),
      feedbacks: normalizeFeedbackList(subtask.feedbacks),
    })),
    feedbacks: normalizeFeedbackList(task.feedbacks),
  };
}

export function addTask(store, input) {
  const title = String(input.title ?? '').trim();
  if (!title) throw new Error('add 需要 --title "<任务标题>"');
  const data = store.load();
  const columnDef = findColumn(data, input.column || 'todo');
  const id = input.id ? String(input.id).trim() : nextTaskId(data.tasks);
  if (!id) throw new Error('任务编号不能为空');
  if (data.tasks.some(task => task.id === id)) throw new Error(`任务编号已存在：${id}`);
  const now = formatNow();
  const owner = input.owner ? String(input.owner).trim() : '';
  const fields = [{ key: '状态', value: input.status ? String(input.status) : columnDef.label }];
  if (input.source) fields.push({ key: '需求来源', value: String(input.source) });
  if (input.accept) fields.push({ key: '验收标准', value: String(input.accept) });
  if (owner) fields.push({ key: '负责人', value: owner });
  const maxSeq = data.tasks.reduce((max, task) => Math.max(max, Number(task.seq) || 0), 0);
  data.tasks.push({
    id,
    seq: maxSeq + 1,
    title,
    column: columnDef.key,
    owner,
    ownerShort: owner ? deriveOwnerShort(owner) : '',
    latestDate: todayStamp(),
    archived: false,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
    fields,
    blocks: [],
    subtasks: [],
    feedbacks: [],
  });
  store.save(data);
  return { taskId: id, columnLabel: columnDef.label, data: store.load() };
}

export function moveTask(store, id, column, options = {}) {
  const data = store.load();
  const task = findTask(data, id);
  const columnDef = findColumn(data, column);
  const now = formatNow();
  task.column = columnDef.key;
  task.latestDate = todayStamp();
  task.updatedAt = now;
  if (task.archived) {
    task.archived = false;
    task.archivedAt = null;
  }
  if (options.owner) {
    const owner = String(options.owner).trim();
    task.owner = owner;
    task.ownerShort = deriveOwnerShort(owner);
    upsertField(task, '负责人', owner);
  }
  upsertField(task, '状态', options.status ? String(options.status) : columnDef.label);
  const traceBits = [now];
  if (options.owner) traceBits.push(String(options.owner).trim());
  if (options.by) traceBits.push(String(options.by).trim());
  appendTrace(task, `${columnDef.label}(${traceBits.join('，')})`);
  if (
    columnDef.key !== 'todo' &&
    !(task.fields || []).some(field => String(field.key).startsWith('认领时间'))
  ) {
    task.fields.push({ key: '认领时间', value: now });
  }
  if (columnDef.key === 'done' || columnDef.key === 'verified') {
    markUnresolvedFeedbacksResolved(task, now);
    for (const subtask of task.subtasks || []) markUnresolvedFeedbacksResolved(subtask, now);
  }
  store.save(data);
  return { taskId: id, columnLabel: columnDef.label, data: store.load() };
}

export function updateTask(store, id, patch = {}) {
  const data = store.load();
  const task = findTask(data, id);
  let changed = false;
  if (patch.title !== undefined) {
    if (!String(patch.title).trim()) throw new Error('--title 不能为空');
    task.title = String(patch.title).trim();
    changed = true;
  }
  if (patch.owner !== undefined) {
    const owner = String(patch.owner).trim();
    task.owner = owner;
    task.ownerShort = deriveOwnerShort(owner);
    upsertField(task, '负责人', owner);
    changed = true;
  }
  if (patch.status !== undefined) {
    upsertField(task, '状态', String(patch.status));
    changed = true;
  }
  for (const field of patch.fields || []) {
    if (!field || !field.key) throw new Error('字段缺少字段名');
    upsertField(task, String(field.key), String(field.value ?? ''));
    changed = true;
  }
  for (const key of patch.removeFields || []) {
    const before = task.fields.length;
    task.fields = task.fields.filter(field => field.key !== key);
    if (task.fields.length === before) throw new Error(`字段不存在：${key}`);
    changed = true;
  }
  if (patch.block !== undefined) {
    const title = String(patch.block?.title ?? '').trim();
    if (!title) throw new Error('block 需要 --title "<块标题>"');
    if (patch.block.body === undefined) throw new Error('block 需要 --body 或 --body-file');
    const body = String(patch.block.body);
    const existing = task.blocks.find(block => block.title === title);
    if (existing) existing.body = body;
    else task.blocks.push({ title, body });
    changed = true;
  }
  if (!changed) {
    throw new Error('update 至少需要 --title / --owner / --status / --field / --remove-field / --block 之一');
  }
  task.latestDate = todayStamp();
  task.updatedAt = formatNow();
  store.save(data);
  return { taskId: id, data: store.load() };
}

export function addSubtask(store, taskId, input = {}) {
  const title = String(input.title ?? '').trim();
  if (!title) throw new Error('subtask add 需要 --title "<子任务标题>"');
  const data = store.load();
  const task = findTask(data, taskId);
  const subId = input.subId ? String(input.subId).trim() : nextSubtaskId(data, task);
  if (
    data.tasks.some(item =>
      (item.subtasks || []).some(subtask => subtask.id === subId),
    )
  ) {
    throw new Error(`子任务编号已存在：${subId}`);
  }
  task.subtasks.push({
    id: subId,
    title,
    status: input.status !== undefined ? String(input.status) : '待开发',
    info: String(input.info ?? ''),
    detail: String(input.detail ?? ''),
    feedbacks: [],
  });
  task.latestDate = todayStamp();
  task.updatedAt = formatNow();
  store.save(data);
  return { subtaskId: subId, taskId, data: store.load() };
}

export function updateSubtask(store, subId, patch = {}) {
  const data = store.load();
  const { task, subtask } = findSubtask(data, subId);
  let changed = false;
  if (patch.title !== undefined) {
    if (!String(patch.title).trim()) throw new Error('--title 不能为空');
    subtask.title = String(patch.title).trim();
    changed = true;
  }
  if (patch.status !== undefined) {
    subtask.status = String(patch.status);
    changed = true;
  }
  if (patch.info !== undefined) {
    subtask.info = String(patch.info);
    changed = true;
  }
  if (patch.detail !== undefined) {
    subtask.detail = String(patch.detail);
    changed = true;
  }
  if (!changed) {
    throw new Error('subtask update 至少需要 --title / --status / --info / --detail 之一');
  }
  task.latestDate = todayStamp();
  task.updatedAt = formatNow();
  store.save(data);
  return { subtaskId: subId, taskId: task.id, data: store.load() };
}

export function removeSubtask(store, subId) {
  const data = store.load();
  const { task, subtask } = findSubtask(data, subId);
  task.subtasks = task.subtasks.filter(item => item !== subtask);
  task.latestDate = todayStamp();
  task.updatedAt = formatNow();
  store.save(data);
  return { subtaskId: subId, taskId: task.id, data: store.load() };
}

export function addFeedback(store, targetId, input = {}) {
  const result = String(input.result ?? '');
  if (!FEEDBACK_LABELS[result]) {
    throw new Error('feedback 需要 --result pass|reject|bug');
  }
  const note = String(input.note ?? '').trim();
  if (result !== 'pass' && !note) {
    throw new Error('反馈 BUG 或验收不通过时必须提供 --note "<说明>"');
  }
  const by = String(input.by ?? '人工').trim() || '人工';
  const data = store.load();
  const { task, subtask } = resolveFeedbackTarget(data, targetId);
  const now = formatNow();
  const label = FEEDBACK_LABELS[result];
  const target = subtask || task;
  target.feedbacks.push({
    at: now,
    by,
    result,
    note,
    resolved: result === 'pass',
  });
  task.latestDate = todayStamp();
  task.updatedAt = now;

  let reopened = false;
  const targetPrefix = subtask ? `子任务 ${subtask.id} ` : '';
  if (result === 'bug' || result === 'reject') {
    if (subtask && DONE_LIKE_STATUS.test(String(subtask.status ?? ''))) {
      subtask.status = '待修复';
    }
    if (!input.keepColumn && (task.column === 'done' || task.column === 'verified')) {
      const doingDef = data.columns.find(item => item.key === 'doing') || {
        key: 'doing',
        label: '进行中',
      };
      task.column = doingDef.key;
      task.archived = false;
      task.archivedAt = null;
      upsertField(task, '状态', `${targetPrefix}${label}，退回${doingDef.label}待修复`);
      appendTrace(task, `${targetPrefix}${label}，退回${doingDef.label}(${now}，${by})`);
      reopened = true;
    } else {
      appendTrace(task, `${targetPrefix}${label}(${now}，${by})`);
    }
  }
  store.save(data);
  return { targetId, result, reopened, data: store.load() };
}

export function archiveTasks(store, { id, verifiedOnly = false } = {}) {
  const data = store.load();
  const now = formatNow();
  const archivedIds = [];
  const archiveOne = task => {
    if (task.archived) return;
    task.archived = true;
    task.archivedAt = now;
    task.updatedAt = now;
    archivedIds.push(task.id);
  };

  if (verifiedOnly) {
    for (const task of data.tasks) {
      if (task.column === 'verified') archiveOne(task);
    }
  } else if (id) {
    const task = findTask(data, id);
    if (task.column !== 'verified') {
      const label = data.columns.find(item => item.key === task.column)?.label || task.column;
      throw new Error(`只有「测试通过」列的任务可以归档：${id}（当前列：${label}）`);
    }
    archiveOne(task);
  } else {
    throw new Error('archive 需要任务编号或 --verified');
  }

  if (archivedIds.length) store.save(data);
  return { archivedIds, data: archivedIds.length ? store.load() : data };
}

export function unarchiveTask(store, id) {
  const data = store.load();
  const task = findTask(data, id);
  if (!task.archived) return { taskId: id, data };
  task.archived = false;
  task.archivedAt = null;
  task.updatedAt = formatNow();
  store.save(data);
  return { taskId: id, data: store.load() };
}

export function importLegacy(store, rawData, options = {}) {
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
    throw new Error('导入数据必须是 tasks.json 对象');
  }
  if (!Array.isArray(rawData.tasks)) throw new Error('导入数据缺少 tasks 数组');
  const current = store.load();
  if (current.tasks.length && !options.force) {
    throw new Error('当前项目已有任务数据，如需覆盖请加 --force');
  }
  const usedIds = new Set();
  const tasks = rawData.tasks.map((task, index) =>
    normalizeImportTask(task || {}, index, usedIds),
  );
  store.save({ columns: DEFAULT_COLUMNS.map(column => ({ ...column })), tasks });
  return { importedCount: tasks.length, data: store.load() };
}
