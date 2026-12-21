import { DEFAULT_COLUMNS, formatNow } from './store.mjs';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderInline(text) {
  return String(text ?? '')
    .split(/(`[^`]+`)/g)
    .map(part => {
      if (/^`[^`]+`$/.test(part)) {
        return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      }
      let html = escapeHtml(part);
      html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      html = html.replace(
        /\[([^\]]+)\]\(([^)\s]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener">$1</a>',
      );
      return html;
    })
    .join('');
}

function indentOf(line) {
  return line.match(/^\s*/)[0].replace(/\t/g, '  ').length;
}

function isListLine(line) {
  return /^\s*([-*]|\d+\.)\s+/.test(line);
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);
}

function isBlockStart(line) {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^#{1,6}\s+/.test(line)) return true;
  if (/^-{3,}$/.test(trimmed)) return true;
  if (trimmed.startsWith('```')) return true;
  if (trimmed.startsWith('|')) return true;
  if (isListLine(line)) return true;
  return false;
}

function parseList(lines, start, levelIndent) {
  const tag = /^\s*\d+\.\s+/.test(lines[start]) ? 'ol' : 'ul';
  let html = `<${tag}>`;
  let liOpen = false;
  let i = start;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      let next = i + 1;
      while (next < lines.length && !lines[next].trim()) next++;
      if (
        next < lines.length &&
        indentOf(lines[next]) >= levelIndent &&
        isListLine(lines[next])
      ) {
        i = next;
        continue;
      }
      break;
    }
    const indent = indentOf(line);
    const match = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (!match) {
      if (liOpen && indent > levelIndent) {
        html += `<br>${renderInline(line.trim())}`;
        i++;
        continue;
      }
      break;
    }
    if (indent < levelIndent) break;
    if (indent > levelIndent) {
      const nested = parseList(lines, i, indent);
      html += nested.html;
      i = nested.next;
      continue;
    }
    if (liOpen) html += '</li>';
    html += `<li>${renderInline(match[3])}`;
    liOpen = true;
    i++;
  }
  if (liOpen) html += '</li>';
  html += `</${tag}>`;
  return { html, next: i };
}

function parseTable(lines, start) {
  const rows = [];
  let i = start;
  while (i < lines.length && lines[i].trim().startsWith('|')) {
    rows.push(lines[i].trim());
    i++;
  }
  if (rows.length < 2 || !isTableSeparator(rows[1])) {
    return { html: `<p>${rows.map(renderInline).join('<br>')}</p>`, next: i };
  }
  const splitRow = row =>
    row
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(cell => cell.trim());
  const headers = splitRow(rows[0]);
  const body = rows.slice(2).map(splitRow);
  const headHtml = headers.map(cell => `<th>${renderInline(cell)}</th>`).join('');
  const bodyHtml = body
    .map(row => `<tr>${row.map(cell => `<td>${renderInline(cell)}</td>`).join('')}</tr>`)
    .join('');
  return {
    html: `<table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`,
    next: i,
  };
}

export function renderMarkdown(source) {
  const lines = String(source ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i++;
      continue;
    }
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push(
        `<pre><code${lang ? ` class="lang-${escapeHtml(lang)}"` : ''}>${escapeHtml(
          code.join('\n'),
        )}</code></pre>`,
      );
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = Math.min(Math.max(heading[1].length, 3), 6);
      out.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      i++;
      continue;
    }
    if (/^-{3,}$/.test(trimmed)) {
      out.push('<hr>');
      i++;
      continue;
    }
    if (trimmed.startsWith('|')) {
      const table = parseTable(lines, i);
      out.push(table.html);
      i = table.next;
      continue;
    }
    if (isListLine(line)) {
      const list = parseList(lines, i, indentOf(line));
      out.push(list.html);
      i = list.next;
      continue;
    }
    const paragraph = [trimmed];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${paragraph.map(renderInline).join('<br>')}</p>`);
  }
  return out.join('\n');
}

function deriveOwnerShort(owner) {
  return String(owner ?? '')
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeColumns(columns) {
  const source = Array.isArray(columns) && columns.length ? columns : DEFAULT_COLUMNS;
  return source.map(column => ({
    key: String(column.key ?? ''),
    label: String(column.label ?? column.key ?? ''),
    sub: String(column.sub ?? ''),
    accent: String(column.accent ?? '#64748b'),
  }));
}

function normalizeFeedbacks(list) {
  return (Array.isArray(list) ? list : []).map(feedback => ({
    at: String(feedback.at ?? ''),
    by: String(feedback.by ?? ''),
    result: String(feedback.result ?? ''),
    note: String(feedback.note ?? ''),
    noteHtml: feedback.note ? renderMarkdown(feedback.note) : '',
    resolved: feedback.resolved === true,
    resolvedAt: feedback.resolvedAt ? String(feedback.resolvedAt) : '',
  }));
}

function normalizeTask(task) {
  const owner = String(task.owner ?? '');
  return {
    id: String(task.id ?? ''),
    title: String(task.title ?? ''),
    column: String(task.column ?? 'todo'),
    owner,
    ownerShort: String(task.ownerShort ?? deriveOwnerShort(owner)),
    latestDate: task.latestDate ? String(task.latestDate) : null,
    archived: task.archived === true,
    archivedAt: task.archivedAt ? String(task.archivedAt) : '',
    createdAt: String(task.createdAt ?? ''),
    updatedAt: String(task.updatedAt ?? ''),
    fields: (Array.isArray(task.fields) ? task.fields : []).map(field => ({
      key: String(field.key ?? ''),
      html: renderMarkdown(field.value ?? ''),
    })),
    subtasks: (Array.isArray(task.subtasks) ? task.subtasks : []).map(subtask => ({
      id: String(subtask.id ?? ''),
      title: String(subtask.title ?? ''),
      status: String(subtask.status ?? ''),
      infoHtml: subtask.info ? renderInline(subtask.info) : '',
      detailHtml: renderMarkdown(subtask.detail ?? ''),
      feedbacks: normalizeFeedbacks(subtask.feedbacks),
    })),
    blocks: (Array.isArray(task.blocks) ? task.blocks : []).map(block => ({
      title: String(block.title ?? ''),
      html: renderMarkdown(block.body ?? ''),
    })),
    feedbacks: normalizeFeedbacks(task.feedbacks),
  };
}

export function buildBoardPayload(data, meta = {}) {
  return {
    generatedAt: String(meta.generatedAt || formatNow()),
    columns: normalizeColumns(data?.columns),
    tasks: (Array.isArray(data?.tasks) ? data.tasks : []).map(normalizeTask),
  };
}
