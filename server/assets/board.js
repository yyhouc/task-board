(function () {
  const AUTH_KEY = 'task-board:auth';
  const LEGACY_TOKEN_KEY = 'task-board:token';
  const LANG_KEY = 'task-board:lang';
  const IDE_KEY = 'task-board:ide';
  const AVATAR_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#6366f1'];
  const ICON_CHEVRON = '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_CALENDAR = '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="3.2" width="12" height="10.8" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.6h12M5.4 1.8v2.4M10.6 1.8v2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const ICON_CHECK = '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="m2.2 6.2 2.5 2.5 5.1-5.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const IDE_PRESETS = [
    { id: 'codebuddy', label: 'CodeBuddy', dir: '.codebuddy/skills' },
    { id: 'claude', label: 'Claude Code', dir: '.claude/skills' },
    { id: 'cursor', label: 'Cursor', dir: '.cursor/skills' },
    { id: 'windsurf', label: 'Windsurf', dir: '.windsurf/skills' },
    { id: 'copilot', label: 'GitHub Copilot', dir: '.github/skills' },
    { id: 'agents', label: '', labelKey: 'ide.agents', dir: '.agents/skills' },
    { id: 'custom', label: '', labelKey: 'ide.custom', dir: '' },
  ];

  const I18N = {
    zh: {
      'app.title': '任务看板',
      'common.close': '关闭',
      'common.cancel': '取消',
      'common.save': '保存',
      'login.adminTab': '管理员登录',
      'login.projectTab': '项目令牌',
      'login.adminDesc': '管理员账号可查看全部项目与全部令牌，并进入任意项目看板。',
      'login.usernamePlaceholder': '管理员账号',
      'login.passwordPlaceholder': '管理员密码',
      'login.adminSubmit': '登录管理后台',
      'login.tokenDesc': '输入项目令牌即可进入对应项目看板（令牌由管理员创建项目时生成，只保存在当前浏览器本地）。',
      'login.tokenPlaceholder': '项目令牌',
      'login.tokenSubmit': '进入看板',
      'login.help': '安装客户端 / 接入指南 →',
      'brand.scopeProject': '项目',
      'brand.scopeAdmin': '管理员账号',
      'brand.updatedAt': '更新于',
      'topbar.switchProject': '切换项目',
      'topbar.addTask': '＋ 新增任务',
      'topbar.archived': '已归档',
      'topbar.expandAll': '全部展开',
      'topbar.collapseAll': '全部收起',
      'topbar.adminConsole': '管理后台',
      'topbar.install': '安装客户端',
      'topbar.logout': '退出登录',
      'footer.sync': '数据存储于服务端 SQLite · 页面与 CLI 实时同步（SSE 推送）· 任务按倒序展示，测试通过后可归档',
      'live.connecting': '正在连接实时推送…',
      'live.connected': '实时推送已连接',
      'live.reconnecting': '实时推送重连中…',
      'live.offline': '实时推送未连接',
      'column.todo': '未完成',
      'column.doing': '进行中',
      'column.done': '已完成',
      'column.verified': '测试通过',
      'columnSub.todo': '需求池（待认领）',
      'columnSub.doing': '已认领 · 执行中',
      'columnSub.done': '开发自测通过',
      'columnSub.verified': '验收可交付',
      'date.today': '今天',
      'date.yesterday': '昨天',
      'date.daysAgo': '{n} 天前',
      'result.pass': '人工验收通过',
      'result.bug': '反馈 BUG',
      'result.reject': '验收不通过',
      'result.fallback': '反馈',
      'fb.resolved': '已处理',
      'fb.open': '待处理',
      'fb.byDefault': '人工',
      'fb.empty': '暂无人工反馈',
      'fb.archivedReadonly': '已归档任务为只读视图，恢复任务后可继续反馈。',
      'fb.passOption': '验收通过',
      'fb.bugOption': '反馈 BUG',
      'fb.rejectOption': '不通过',
      'fb.notePlaceholder': '反馈说明（BUG 现象 / 验收意见；BUG 与不通过必填）',
      'fb.byPlaceholder': '反馈人（选填）',
      'fb.submit': '提交反馈',
      'fb.subtaskHint': '提交后实时写入服务端 SQLite；BUG / 不通过反馈会把子任务置为待修复，并让已完成/测试通过的主任务退回进行中。',
      'fb.taskHint': '提交后实时写入服务端 SQLite，页面与 CLI 同步。',
      'fb.taskReopenHint': 'BUG / 不通过反馈会让任务退回进行中待修复。',
      'fb.panelTitle': '人工反馈',
      'fb.count': '共 {count} 条',
      'subtask.info': '摘要',
      'subtask.detail': '明细',
      'subtask.verified': '已验证 {n}',
      'subtask.done': '已完成 {n}',
      'subtask.pending': '待推进 {n}',
      'subtask.other': '其它 {n}',
      'subtask.total': '共 {n} 项',
      'subtask.listTitle': '子任务列表',
      'card.unassigned': '未指定',
      'card.archivedAt': '已归档 {at}',
      'card.split': '拆分 {n} 项',
      'card.feedbackPending': '人工反馈待处理 {n} 项',
      'card.manualPassed': '人工通过',
      'card.feedbackResolved': '{label}已处理',
      'card.subtaskFeedbackPending': '子任务反馈待处理 {n} 项',
      'card.restore': '恢复',
      'card.moveTo': '移动到',
      'card.moveAria': '移动任务 {id}',
      'card.archive': '归档',
      'card.owner': '负责人：{name}',
      'card.taskDetail': '任务详情',
      'card.subtasks': '子任务列表',
      'card.feedback': '人工反馈',
      'board.noArchived': '暂无归档任务',
      'board.archivedHead': '已归档任务',
      'board.archivedSummary': '共 {n} 项 · 按归档时间倒序',
      'board.empty': '暂无任务',
      'admin.title': '管理后台',
      'admin.subtitle': '管理员可查看全部项目与全部令牌，并进入任意项目看板。',
      'admin.enterBoard': '进入项目看板',
      'admin.newProject': '＋ 新建项目',
      'admin.newToken': '＋ 生成令牌',
      'admin.projectsTitle': '全部项目',
      'admin.tokensTitle': '全部令牌',
      'admin.projectCount': '共 {n} 个',
      'admin.tokenCount': '共 {total} 个（有效 {active}）',
      'admin.thProjectName': '项目名称',
      'admin.thProjectKey': '项目标识',
      'admin.thTokenCount': '有效令牌',
      'admin.thCreatedAt': '创建时间',
      'admin.thActions': '操作',
      'admin.viewBoard': '查看看板',
      'admin.genToken': '生成令牌',
      'admin.delete': '删除',
      'admin.revoke': '吊销',
      'admin.emptyProjects': '暂无项目，点击右上角「新建项目」创建。',
      'admin.emptyTokens': '暂无令牌，点击右上角「生成令牌」为本项目创建令牌。',
      'admin.thProject': '所属项目',
      'admin.thTokenId': '令牌 ID',
      'admin.thLabel': '备注',
      'admin.thRole': '权限',
      'admin.thStatus': '状态',
      'admin.thLastUsed': '最近使用',
      'admin.never': '从未',
      'admin.roleReadonly': '只读',
      'admin.roleWrite': '读写',
      'admin.badgeRevoked': '已吊销',
      'admin.badgeActive': '有效',
      'taskModal.title': '新增任务',
      'taskModal.titleLabel': '任务标题',
      'taskModal.titlePlaceholder': '一句话描述需求',
      'taskModal.sourceLabel': '需求来源',
      'taskModal.sourcePlaceholder': '用户口述 / 截图 / 工单',
      'taskModal.acceptLabel': '验收标准',
      'taskModal.acceptPlaceholder': '可判定的验收条件',
      'taskModal.ownerLabel': '负责人',
      'taskModal.ownerPlaceholder': '选填',
      'taskModal.columnLabel': '初始列',
      'projectModal.title': '新建项目',
      'projectModal.nameLabel': '项目名称',
      'projectModal.namePlaceholder': '例如：合同项目',
      'projectModal.keyLabel': '项目标识（可选）',
      'projectModal.keyPlaceholder': '小写字母、数字、- 或 _，留空自动生成',
      'projectModal.submit': '创建项目',
      'tokenModal.title': '生成令牌',
      'tokenModal.projectLabel': '所属项目',
      'tokenModal.labelLabel': '备注',
      'tokenModal.labelPlaceholder': '例如：前端联调 / CI',
      'tokenModal.roleLabel': '权限',
      'tokenModal.submit': '生成令牌',
      'role.writeOption': '读写（write）',
      'role.readonlyOption': '只读（readonly）',
      'tokenResult.title': '令牌已生成',
      'tokenResult.done': '我已保存',
      'tokenResult.tip': '令牌明文只显示这一次，请立即保存。服务端只保存令牌哈希，关闭后无法再次查看明文。',
      'tokenResult.project': '项目',
      'tokenResult.token': '令牌',
      'tokenResult.copy': '复制',
      'tokenResult.installTitle': '安装 Skill 并接入当前项目',
      'tokenResult.copyInstall': '复制安装命令',
      'tokenResult.ideLabel': '常用 IDE 编辑器',
      'tokenResult.pathLabel': 'Skills 安装目录（支持自定义路径）',
      'tokenResult.pathPlaceholder': '例如 .codebuddy/skills 或 ~/.claude/skills',
      'tokenResult.pathHint': '路径相对项目根目录；也可填写绝对路径或 ~/ 开头的用户级目录。',
      'tokenResult.injectOption': '同时向项目 AGENT.md 注入工作流规则（可选，默认关闭）',
      'tokenResult.injectHint': '默认只写入连接配置，不修改 AGENT.md，避免所有 AI 对话都自动创建任务；需要时再勾选，或在项目内手动运行 inject。',
      'tokenResult.extractHintBefore': '解压后得到',
      'tokenResult.extractHintAfter': '（可直接放入任意 IDE skills 目录）。更多说明见',
      'tokenResult.installGuide': '安装客户端 / 接入指南',
      'tokenResult.orDirect': '，或直接',
      'tokenResult.downloadZip': '下载 Skill 压缩包 task-board-skill.zip',
      'ide.agents': 'Agent Skills（通用）',
      'ide.custom': '自定义路径…',
      'msg.connectError': '无法连接任务板服务',
      'msg.badResponse': '服务端返回异常（HTTP {status}）',
      'msg.requestFailed': '请求失败（HTTP {status}）',
      'msg.sessionExpired': '登录已失效，请重新登录',
      'msg.createProjectFirst': '请先创建项目',
      'msg.moved': '已移动到「{label}」',
      'msg.archived': '已归档 {id}',
      'msg.restored': '已恢复 {id}',
      'msg.feedbackRequired': '反馈 BUG 或验收不通过时请填写反馈说明',
      'msg.feedbackSubmitted': '反馈已提交',
      'msg.feedbackReopened': '反馈已提交，任务已退回进行中',
      'msg.titleRequired': '请填写任务标题',
      'msg.taskAdded': '已新增任务 {id}',
      'msg.projectNameRequired': '请填写项目名称',
      'msg.projectCreated': '已创建项目 {name}',
      'msg.projectRequired': '请选择所属项目',
      'msg.revokeConfirm': '确认吊销令牌 {id}？吊销后使用该令牌的客户端将无法继续访问，记录仍会保留在列表中。',
      'msg.revoked': '已吊销令牌 {id}',
      'msg.deleteTokenConfirm': '确认删除令牌 {id}？删除后该令牌记录将从服务端永久移除，客户端将无法继续访问。',
      'msg.tokenDeleted': '已删除令牌 {id}',
      'msg.deleteProjectConfirm': '确认删除项目 {label}？将同时删除该项目全部令牌、任务、子任务和反馈数据，且不可恢复。',
      'msg.projectDeleted': '已删除项目 {label}',
      'msg.copied': '已复制',
      'msg.copyFailed': '复制失败，请手动选择复制',
      'msg.adminCredentialsRequired': '请输入管理员账号和密码',
      'msg.tokenRequired': '请输入令牌',
      'msg.projectDeletedEvent': '项目已被管理员删除',
    },
    en: {
      'app.title': 'Task Board',
      'common.close': 'Close',
      'common.cancel': 'Cancel',
      'common.save': 'Save',
      'login.adminTab': 'Admin Login',
      'login.projectTab': 'Project Token',
      'login.adminDesc': 'Admin account can view all projects and tokens, and open any project board.',
      'login.usernamePlaceholder': 'Admin username',
      'login.passwordPlaceholder': 'Admin password',
      'login.adminSubmit': 'Sign In to Admin',
      'login.tokenDesc': 'Enter a project token to open its board (created by admin when creating a project; stored only in this browser).',
      'login.tokenPlaceholder': 'Project token',
      'login.tokenSubmit': 'Open Board',
      'login.help': 'Install Client / Setup Guide →',
      'brand.scopeProject': 'Project',
      'brand.scopeAdmin': 'Admin',
      'brand.updatedAt': 'Updated',
      'topbar.switchProject': 'Switch project',
      'topbar.addTask': '+ New Task',
      'topbar.archived': 'Archived',
      'topbar.expandAll': 'Expand All',
      'topbar.collapseAll': 'Collapse All',
      'topbar.adminConsole': 'Admin Console',
      'topbar.install': 'Install Client',
      'topbar.logout': 'Sign Out',
      'footer.sync': 'Stored in server SQLite · Synced with CLI in real time (SSE) · Newest tasks first; verified tasks can be archived',
      'live.connecting': 'Connecting live updates…',
      'live.connected': 'Live updates connected',
      'live.reconnecting': 'Reconnecting live updates…',
      'live.offline': 'Live updates offline',
      'column.todo': 'To Do',
      'column.doing': 'In Progress',
      'column.done': 'Done',
      'column.verified': 'Verified',
      'columnSub.todo': 'Backlog (unclaimed)',
      'columnSub.doing': 'Claimed · In progress',
      'columnSub.done': 'Dev self-test passed',
      'columnSub.verified': 'Ready for delivery',
      'date.today': 'Today',
      'date.yesterday': 'Yesterday',
      'date.daysAgo': '{n} days ago',
      'result.pass': 'Manually Accepted',
      'result.bug': 'Bug Report',
      'result.reject': 'Rejected',
      'result.fallback': 'Feedback',
      'fb.resolved': 'Resolved',
      'fb.open': 'Open',
      'fb.byDefault': 'Manual',
      'fb.empty': 'No feedback yet',
      'fb.archivedReadonly': 'Archived tasks are read-only. Restore the task to add feedback.',
      'fb.passOption': 'Accept',
      'fb.bugOption': 'Bug',
      'fb.rejectOption': 'Reject',
      'fb.notePlaceholder': 'Feedback note (bug details / acceptance comments; required for bug/reject)',
      'fb.byPlaceholder': 'Reporter (optional)',
      'fb.submit': 'Submit Feedback',
      'fb.subtaskHint': 'Writes to server SQLite in real time; bug/reject marks the subtask for fix and reopens done/verified tasks to In Progress.',
      'fb.taskHint': 'Writes to server SQLite in real time; synced with CLI.',
      'fb.taskReopenHint': 'Bug/reject feedback reopens the task to In Progress.',
      'fb.panelTitle': 'Feedback',
      'fb.count': '{count} total',
      'subtask.info': 'Summary',
      'subtask.detail': 'Details',
      'subtask.verified': 'Verified {n}',
      'subtask.done': 'Done {n}',
      'subtask.pending': 'Pending {n}',
      'subtask.other': 'Other {n}',
      'subtask.total': '{n} items',
      'subtask.listTitle': 'Subtasks',
      'card.unassigned': 'Unassigned',
      'card.archivedAt': 'Archived {at}',
      'card.split': '{n} subtasks',
      'card.feedbackPending': '{n} open feedback',
      'card.manualPassed': 'Manually passed',
      'card.feedbackResolved': '{label} resolved',
      'card.subtaskFeedbackPending': '{n} open subtask feedback',
      'card.restore': 'Restore',
      'card.moveTo': 'Move to',
      'card.moveAria': 'Move task {id}',
      'card.archive': 'Archive',
      'card.owner': 'Owner: {name}',
      'card.taskDetail': 'Details',
      'card.subtasks': 'Subtasks',
      'card.feedback': 'Feedback',
      'board.noArchived': 'No archived tasks',
      'board.archivedHead': 'Archived Tasks',
      'board.archivedSummary': '{n} items · newest archived first',
      'board.empty': 'No tasks',
      'admin.title': 'Admin Console',
      'admin.subtitle': 'View all projects and all tokens, and open any project board.',
      'admin.enterBoard': 'Open Project Board',
      'admin.newProject': '+ New Project',
      'admin.newToken': '+ New Token',
      'admin.projectsTitle': 'All Projects',
      'admin.tokensTitle': 'All Tokens',
      'admin.projectCount': '{n} total',
      'admin.tokenCount': '{total} total ({active} active)',
      'admin.thProjectName': 'Project Name',
      'admin.thProjectKey': 'Project Key',
      'admin.thTokenCount': 'Active Tokens',
      'admin.thCreatedAt': 'Created At',
      'admin.thActions': 'Actions',
      'admin.viewBoard': 'View Board',
      'admin.genToken': 'New Token',
      'admin.delete': 'Delete',
      'admin.revoke': 'Revoke',
      'admin.emptyProjects': 'No projects yet. Click "+ New Project" to create one.',
      'admin.emptyTokens': 'No tokens yet. Click "+ New Token" to create one.',
      'admin.thProject': 'Project',
      'admin.thTokenId': 'Token ID',
      'admin.thLabel': 'Note',
      'admin.thRole': 'Role',
      'admin.thStatus': 'Status',
      'admin.thLastUsed': 'Last Used',
      'admin.never': 'Never',
      'admin.roleReadonly': 'Read-only',
      'admin.roleWrite': 'Read & Write',
      'admin.badgeRevoked': 'Revoked',
      'admin.badgeActive': 'Active',
      'taskModal.title': 'New Task',
      'taskModal.titleLabel': 'Task Title',
      'taskModal.titlePlaceholder': 'One-line requirement',
      'taskModal.sourceLabel': 'Source',
      'taskModal.sourcePlaceholder': 'User request / Screenshot / Ticket',
      'taskModal.acceptLabel': 'Acceptance Criteria',
      'taskModal.acceptPlaceholder': 'Verifiable acceptance criteria',
      'taskModal.ownerLabel': 'Owner',
      'taskModal.ownerPlaceholder': 'Optional',
      'taskModal.columnLabel': 'Initial Column',
      'projectModal.title': 'New Project',
      'projectModal.nameLabel': 'Project Name',
      'projectModal.namePlaceholder': 'e.g. Contract Project',
      'projectModal.keyLabel': 'Project Key (optional)',
      'projectModal.keyPlaceholder': 'lowercase letters, digits, - or _; empty to auto-generate',
      'projectModal.submit': 'Create Project',
      'tokenModal.title': 'New Token',
      'tokenModal.projectLabel': 'Project',
      'tokenModal.labelLabel': 'Note',
      'tokenModal.labelPlaceholder': 'e.g. Frontend / CI',
      'tokenModal.roleLabel': 'Role',
      'tokenModal.submit': 'Generate Token',
      'role.writeOption': 'Read & Write (write)',
      'role.readonlyOption': 'Read-only (readonly)',
      'tokenResult.title': 'Token Created',
      'tokenResult.done': 'I Have Saved It',
      'tokenResult.tip': 'Token plaintext is shown only once. Save it now. The server only stores a hash and cannot show it again.',
      'tokenResult.project': 'Project',
      'tokenResult.token': 'Token',
      'tokenResult.copy': 'Copy',
      'tokenResult.installTitle': 'Install Skill & Connect This Project',
      'tokenResult.copyInstall': 'Copy Install Commands',
      'tokenResult.ideLabel': 'Common IDE Editor',
      'tokenResult.pathLabel': 'Skills Directory (custom path supported)',
      'tokenResult.pathPlaceholder': 'e.g. .codebuddy/skills or ~/.claude/skills',
      'tokenResult.pathHint': 'Relative to project root; absolute paths or ~/ user-level paths are also supported.',
      'tokenResult.injectOption': 'Also inject workflow rules into project AGENT.md (optional, off by default)',
      'tokenResult.injectHint': 'By default only connection config is written; AGENT.md is untouched so not every AI conversation creates tasks. Enable this option or run inject manually when needed.',
      'tokenResult.extractHintBefore': 'Extracted to',
      'tokenResult.extractHintAfter': ' (ready for any IDE skills directory). Learn more at',
      'tokenResult.installGuide': 'Install Client / Setup Guide',
      'tokenResult.orDirect': ', or directly',
      'tokenResult.downloadZip': 'download task-board-skill.zip',
      'ide.agents': 'Agent Skills (generic)',
      'ide.custom': 'Custom path…',
      'msg.connectError': 'Cannot connect to Task Board server',
      'msg.badResponse': 'Unexpected server response (HTTP {status})',
      'msg.requestFailed': 'Request failed (HTTP {status})',
      'msg.sessionExpired': 'Session expired, please sign in again',
      'msg.createProjectFirst': 'Please create a project first',
      'msg.moved': 'Moved to "{label}"',
      'msg.archived': 'Archived {id}',
      'msg.restored': 'Restored {id}',
      'msg.feedbackRequired': 'Please add a note for bug/reject feedback',
      'msg.feedbackSubmitted': 'Feedback submitted',
      'msg.feedbackReopened': 'Feedback submitted; task reopened to In Progress',
      'msg.titleRequired': 'Please enter a task title',
      'msg.taskAdded': 'Added task {id}',
      'msg.projectNameRequired': 'Please enter a project name',
      'msg.projectCreated': 'Created project {name}',
      'msg.projectRequired': 'Please select a project',
      'msg.revokeConfirm': 'Revoke token {id}? Clients using it will lose access immediately; the record stays in the list.',
      'msg.revoked': 'Revoked token {id}',
      'msg.deleteTokenConfirm': 'Delete token {id}? The token record will be permanently removed and clients will lose access immediately.',
      'msg.tokenDeleted': 'Deleted token {id}',
      'msg.deleteProjectConfirm': 'Delete project {label}? All tokens, tasks, subtasks and feedback of this project will be permanently removed.',
      'msg.projectDeleted': 'Deleted project {label}',
      'msg.copied': 'Copied',
      'msg.copyFailed': 'Copy failed, please select and copy manually',
      'msg.adminCredentialsRequired': 'Please enter admin username and password',
      'msg.tokenRequired': 'Please enter a token',
      'msg.projectDeletedEvent': 'This project was deleted by an admin',
    },
  };

  const state = {
    auth: readStoredAuth(),
    lang: readStoredLang(),
    data: null,
    adminProjects: [],
    adminTokens: [],
    showArchived: false,
    openPanels: new Set(),
    liveStatus: 'connecting',
    tokenResult: null,
    eventsAbort: null,
    eventsRetryTimer: null,
  };
  const RESULT_KEYS = { pass: 'pass', bug: 'bug', reject: 'reject' };

  const board = document.getElementById('board');
  const app = document.getElementById('app');
  const loginScreen = document.getElementById('login-screen');
  const adminLoginForm = document.getElementById('admin-login-form');
  const loginUsername = document.getElementById('login-username');
  const loginPassword = document.getElementById('login-password');
  const adminLoginError = document.getElementById('admin-login-error');
  const tokenLoginForm = document.getElementById('token-login-form');
  const loginToken = document.getElementById('login-token');
  const loginError = document.getElementById('login-error');
  const taskModal = document.getElementById('task-modal');
  const taskForm = document.getElementById('task-form');
  const projectModal = document.getElementById('project-modal');
  const projectForm = document.getElementById('project-form');
  const tokenModal = document.getElementById('token-modal');
  const tokenForm = document.getElementById('token-form');
  const tokenResultModal = document.getElementById('token-result-modal');
  const tokenResultContent = document.getElementById('token-result-content');
  const adminView = document.getElementById('admin-view');
  const adminProjectsEl = document.getElementById('admin-projects');
  const adminTokensEl = document.getElementById('admin-tokens');
  const adminProjectCount = document.getElementById('admin-project-count');
  const adminTokenCount = document.getElementById('admin-token-count');
  const projectSelect = document.getElementById('project-select');
  const scopeLabel = document.getElementById('scope-label');
  const projectNameEl = document.getElementById('project-name');
  const generatedAtEl = document.getElementById('generated-at');
  const adminConsoleBtn = document.getElementById('admin-console-btn');
  const liveStatusEl = document.getElementById('live-status');
  const liveWrapEl = document.getElementById('live-wrap');
  const updatedWrapEl = document.getElementById('updated-wrap');

  function t(key, vars) {
    const dict = I18N[state.lang] || I18N.zh;
    let text = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : I18N.zh[key];
    if (text === undefined) text = key;
    if (vars) {
      text = text.replace(/\{(\w+)\}/g, function (match, name) {
        return vars[name] === undefined ? match : String(vars[name]);
      });
    }
    return text;
  }

  function readStoredLang() {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (error) {
      /* ignore */
    }
    const nav = String((navigator.languages && navigator.languages[0]) || navigator.language || 'zh').toLowerCase();
    return nav.indexOf('en') === 0 ? 'en' : 'zh';
  }

  function storeLang(lang) {
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch (error) {
      /* ignore */
    }
  }

  function updateLiveStatus() {
    if (!liveStatusEl) return;
    const key = state.liveStatus === 'connected'
      ? 'live.connected'
      : state.liveStatus === 'reconnecting'
        ? 'live.reconnecting'
        : state.liveStatus === 'offline'
          ? 'live.offline'
          : 'live.connecting';
    liveStatusEl.textContent = t(key);
    liveStatusEl.setAttribute('data-state', state.liveStatus);
  }

  function applyI18n() {
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    document.title = t('app.title') + ' · www.yyhouc.com';
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      element.textContent = t(element.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (element) {
      element.setAttribute('placeholder', t(element.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(function (element) {
      element.setAttribute('aria-label', t(element.getAttribute('data-i18n-aria-label')));
    });
    document.querySelectorAll('[data-lang-toggle]').forEach(function (button) {
      button.textContent = state.lang === 'en' ? '中文' : 'EN';
    });
    updateLiveStatus();
  }

  function setLanguage(lang) {
    state.lang = lang === 'en' ? 'en' : 'zh';
    storeLang(state.lang);
    applyI18n();
    if (state.data) render();
    if (isAdmin()) renderAdmin();
    updateChrome();
    if (state.tokenResult && !tokenResultModal.hidden) showTokenResult(state.tokenResult);
  }

  function readStoredIde() {
    try {
      const raw = window.localStorage.getItem(IDE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const preset = IDE_PRESETS.find(function (item) { return item.id === parsed.id; });
          return {
            id: preset ? preset.id : 'custom',
            path: typeof parsed.path === 'string' && parsed.path ? parsed.path : (preset ? preset.dir : '.codebuddy/skills'),
          };
        }
      }
    } catch (error) {
      /* ignore */
    }
    return { id: 'codebuddy', path: '.codebuddy/skills' };
  }

  function storeIde(id, path) {
    try {
      window.localStorage.setItem(IDE_KEY, JSON.stringify({ id: id, path: path }));
    } catch (error) {
      /* ignore */
    }
  }

  function shellQuotePath(value) {
    const raw = String(value || '').trim() || '.codebuddy/skills';
    if (/^[A-Za-z0-9_./~:@+-]+$/.test(raw)) return raw;
    return '"' + raw.replace(/(["\\$`])/g, '\\$1') + '"';
  }

  function ideLabel(preset) {
    return preset.labelKey ? t(preset.labelKey) : preset.label;
  }

  function buildInstallCommands(origin, token, skillDir, injectAgent) {
    const dir = shellQuotePath(skillDir);
    const cli = 'node ' + dir + '/task-board/scripts/cli.mjs';
    const lines = [
      'curl -fsSL ' + origin + '/download/task-board-skill.zip -o task-board-skill.zip',
      'mkdir -p ' + dir + ' && unzip -o task-board-skill.zip -d ' + dir,
      cli + ' config --url ' + origin + ' --token ' + token,
    ];
    if (injectAgent) lines.push(cli + ' inject');
    return lines.join('\n');
  }

  function emptyAuth() {
    return { mode: 'project', token: '', username: '', projectKey: '', view: 'board' };
  }

  function readStoredAuth() {
    try {
      const raw = window.localStorage.getItem(AUTH_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.token === 'string' && parsed.token) {
          return {
            mode: parsed.mode === 'admin' ? 'admin' : 'project',
            token: parsed.token,
            username: parsed.username || '',
            projectKey: parsed.projectKey || '',
            view: parsed.mode === 'admin' && parsed.view === 'admin' ? 'admin' : 'board',
          };
        }
      }
      const legacy = window.localStorage.getItem(LEGACY_TOKEN_KEY) || '';
      if (legacy) return { mode: 'project', token: legacy, username: '', projectKey: '', view: 'board' };
    } catch (error) {
      /* localStorage 不可用时仅保留内存态 */
    }
    return emptyAuth();
  }

  function storeAuth() {
    try {
      if (state.auth.token) {
        window.localStorage.setItem(AUTH_KEY, JSON.stringify(state.auth));
        window.localStorage.removeItem(LEGACY_TOKEN_KEY);
      } else {
        window.localStorage.removeItem(AUTH_KEY);
        window.localStorage.removeItem(LEGACY_TOKEN_KEY);
      }
    } catch (error) {
      /* 浏览器禁用 localStorage 时仅保留内存态 */
    }
  }

  function isAdmin() {
    return state.auth.mode === 'admin';
  }

  function withProjectQuery(url) {
    if (!isAdmin() || !state.auth.projectKey) return url;
    if (!url.startsWith('/api/') || url.startsWith('/api/admin/') || url === '/api/install-info') return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'project=' + encodeURIComponent(state.auth.projectKey);
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function colorFor(seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    return AVATAR_COLORS[hash % AVATAR_COLORS.length];
  }

  function dateLabel(isoDate) {
    if (!isoDate) return '';
    const parts = isoDate.split('-').map(Number);
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((today - target) / 86400000);
    if (diff === 0) return t('date.today');
    if (diff === 1) return t('date.yesterday');
    if (diff > 1 && diff < 7) return t('date.daysAgo', { n: diff });
    return String(parts[1]).padStart(2, '0') + '-' + String(parts[2]).padStart(2, '0');
  }

  function statusClass(status) {
    if (/验证通过|已验证|测试通过|verified|passed/i.test(status)) return 'st-success';
    if (/已完成|completed|^done$/i.test(status)) return 'st-progress';
    if (/待验证|受限|待做|待开发|未开始|进行中|开发中|待修复|pending|todo|in progress|blocked|to fix/i.test(status)) return 'st-pending';
    return 'st-muted';
  }

  function resultLabel(result) {
    return RESULT_KEYS[result] ? t('result.' + result) : (result || t('result.fallback'));
  }

  function resultClass(result) {
    return 'fb-' + (RESULT_KEYS[result] ? result : 'done');
  }

  function columnLabel(columnKey) {
    const translated = t('column.' + columnKey);
    if (translated !== 'column.' + columnKey) return translated;
    if (!state.data) return columnKey;
    const column = state.data.columns.find(function (item) { return item.key === columnKey; });
    return column ? column.label : columnKey;
  }

  function columnSub(column) {
    const translated = t('columnSub.' + column.key);
    return translated !== 'columnSub.' + column.key ? translated : column.sub;
  }

  async function request(method, url, body, token) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(withProjectQuery(url), {
        method: method,
        headers: headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      throw new Error(t('msg.connectError'));
    }
    let json = {};
    try {
      json = await response.json();
    } catch (error) {
      throw new Error(t('msg.badResponse', { status: response.status }));
    }
    if (!response.ok || json.ok === false) {
      const failure = new Error(json.error || t('msg.requestFailed', { status: response.status }));
      failure.status = response.status;
      throw failure;
    }
    return json;
  }

  function api(method, url, body) {
    return request(method, url, body, state.auth.token);
  }

  function setLiveStatus(status) {
    state.liveStatus = status;
    updateLiveStatus();
  }

  function closeEventStream() {
    clearTimeout(state.eventsRetryTimer);
    state.eventsRetryTimer = null;
    if (state.eventsAbort) {
      const controller = state.eventsAbort;
      state.eventsAbort = null;
      try {
        controller.abort();
      } catch (error) {
        /* ignore */
      }
    }
  }

  function handleSseBlock(block) {
    let eventName = 'message';
    const dataLines = [];
    block.split(/\r?\n/).forEach(function (line) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
    });
    if (!dataLines.length) return;
    const raw = dataLines.join('\n');
    if (eventName === 'state') {
      try {
        const json = JSON.parse(raw);
        if (isAdmin() && state.auth.projectKey && json.project && json.project.key !== state.auth.projectKey) return;
        applyState(json);
      } catch (error) {
        /* ignore malformed event */
      }
      return;
    }
    if (eventName === 'project-deleted') {
      const message = t('msg.projectDeletedEvent');
      showToast(message);
      closeEventStream();
      if (isAdmin()) openAdminConsole();
      else resetAuth(message, 'project');
    }
  }

  async function connectEventStream() {
    closeEventStream();
    if (!state.auth.token) return;
    const controller = new AbortController();
    state.eventsAbort = controller;
    setLiveStatus('connecting');
    let url = '/api/events';
    if (isAdmin() && state.auth.projectKey) {
      url += '?project=' + encodeURIComponent(state.auth.projectKey);
    }
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + state.auth.token, Accept: 'text/event-stream' },
        cache: 'no-store',
        signal: controller.signal,
      });
      if (state.eventsAbort !== controller) return;
      if (response.status === 401) {
        state.eventsAbort = null;
        handleUnauthorized();
        return;
      }
      if (!response.ok || !response.body) throw new Error('stream failed');
      setLiveStatus('connected');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        let index;
        while ((index = buffer.indexOf('\n\n')) >= 0) {
          const block = buffer.slice(0, index);
          buffer = buffer.slice(index + 2);
          handleSseBlock(block);
          if (state.eventsAbort !== controller) return;
        }
      }
    } catch (error) {
      if (error && error.name === 'AbortError') return;
    }
    if (state.eventsAbort !== controller) return;
    state.eventsAbort = null;
    if (!state.auth.token) {
      setLiveStatus('offline');
      return;
    }
    setLiveStatus('reconnecting');
    state.eventsRetryTimer = setTimeout(function () {
      if (state.auth.token) connectEventStream();
    }, 3000);
  }

  function setLoginTab(tab) {
    const isAdminTab = tab !== 'project';
    document.querySelectorAll('[data-login-tab]').forEach(function (button) {
      const active = (button.getAttribute('data-login-tab') === 'admin') === isAdminTab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    adminLoginForm.hidden = !isAdminTab;
    tokenLoginForm.hidden = isAdminTab;
    loginError.textContent = '';
    adminLoginError.textContent = '';
    setTimeout(function () {
      if (isAdminTab) loginPassword.focus();
      else loginToken.focus();
    }, 0);
  }

  function showLogin(message, tab) {
    loginScreen.hidden = false;
    app.hidden = true;
    adminLoginError.textContent = '';
    loginError.textContent = '';
    if (tab === 'project') {
      setLoginTab('project');
      loginError.textContent = message || '';
    } else {
      setLoginTab('admin');
      adminLoginError.textContent = message || '';
    }
    loginToken.value = '';
  }

  function showApp() {
    loginScreen.hidden = true;
    app.hidden = false;
  }

  function resetAuth(message, tab) {
    const previousMode = state.auth.mode;
    closeEventStream();
    state.auth = emptyAuth();
    state.data = null;
    state.adminProjects = [];
    state.adminTokens = [];
    closeAllModals();
    storeAuth();
    setLiveStatus('offline');
    showLogin(message || '', tab || (previousMode === 'admin' ? 'admin' : 'project'));
  }

  function handleUnauthorized(message) {
    resetAuth(message || t('msg.sessionExpired'));
  }

  function applyState(json) {
    state.data = json;
    if (isAdmin() && json.project && json.project.key && !state.auth.projectKey) {
      state.auth.projectKey = json.project.key;
      storeAuth();
    }
    render();
  }


  async function loadAdminOverview() {
    const results = await Promise.all([
      api('GET', '/api/admin/projects'),
      api('GET', '/api/admin/tokens'),
    ]);
    state.adminProjects = results[0].projects || [];
    state.adminTokens = results[1].tokens || [];
    if (!state.adminProjects.some(function (project) { return project.key === state.auth.projectKey; })) {
      state.auth.projectKey = state.adminProjects.length ? state.adminProjects[0].key : '';
      storeAuth();
    }
  }

  async function refreshAdminView() {
    await loadAdminOverview();
    renderAdmin();
    updateChrome();
  }

  async function openAdminConsole() {
    if (!isAdmin()) return;
    closeEventStream();
    setLiveStatus('offline');
    state.auth.view = 'admin';
    storeAuth();
    try {
      await refreshAdminView();
      showApp();
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      showToast(error.message);
    }
  }

  async function enterProjectBoard(projectKey) {
    if (isAdmin()) {
      if (projectKey) state.auth.projectKey = projectKey;
      if (!state.auth.projectKey) {
        showToast(t('msg.createProjectFirst'));
        return;
      }
      state.auth.view = 'board';
      storeAuth();
    }
    try {
      const json = await api('GET', '/api/state');
      applyState(json);
      showApp();
      updateChrome();
      connectEventStream();
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      showToast(error.message);
    }
  }

  async function loadState() {
    if (!state.auth.token) {
      showLogin('', isAdmin() ? 'admin' : 'project');
      return;
    }
    try {
      if (isAdmin()) {
        await loadAdminOverview();
        if (state.auth.view === 'admin' || !state.auth.projectKey) {
          closeEventStream();
          setLiveStatus('offline');
          state.auth.view = 'admin';
          state.auth.projectKey = state.adminProjects.length ? (state.auth.projectKey || state.adminProjects[0].key) : '';
          storeAuth();
          renderAdmin();
          updateChrome();
          showApp();
          return;
        }
        const json = await api('GET', '/api/state');
        applyState(json);
        updateChrome();
        showApp();
        connectEventStream();
        return;
      }
      const json = await api('GET', '/api/state');
      applyState(json);
      updateChrome();
      showApp();
      connectEventStream();
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (state.data) showToast(error.message);
      else showLogin(error.message, isAdmin() ? 'admin' : 'project');
    }
  }

  function isOpen(panelId) {
    return state.openPanels.has(panelId);
  }

  function expandedAttr(panelId) {
    return ' aria-expanded="' + (isOpen(panelId) ? 'true' : 'false') + '"';
  }

  function hiddenAttr(panelId) {
    return isOpen(panelId) ? '' : ' hidden';
  }

  function subtaskToggle(panelId, label, disabled, countText) {
    return '<button type="button" class="subtask-toggle" data-toggle="panel"' + expandedAttr(panelId) +
      ' aria-controls="' + esc(panelId) + '"' + (disabled ? ' disabled' : '') + '>' +
      '<span class="fold-btn fold-btn-sm" aria-hidden="true">' + ICON_CHEVRON + '</span>' +
      '<span>' + esc(label) + '</span>' +
      (countText ? '<span class="toggle-count">' + esc(countText) + '</span>' : '') +
    '</button>';
  }

  function panelToggle(panelId, label, countText, disabled) {
    return '<button type="button" class="detail-toggle" data-toggle="panel"' + expandedAttr(panelId) +
      ' aria-controls="' + esc(panelId) + '"' + (disabled ? ' disabled' : '') + '>' +
      '<span class="fold-btn" aria-hidden="true">' + ICON_CHEVRON + '</span>' +
      '<span>' + esc(label) + '</span>' +
      (countText ? '<span class="toggle-count">' + esc(countText) + '</span>' : '') +
    '</button>';
  }

  function renderPersistedFeedback(feedback) {
    return '<div class="feedback-item">' +
      '<div class="feedback-head">' +
        '<span class="fb-badge ' + resultClass(feedback.result) + '">' + esc(resultLabel(feedback.result)) + '</span>' +
        (feedback.resolved
          ? '<span class="fb-state done">' + esc(t('fb.resolved')) + '</span>'
          : '<span class="fb-state open">' + esc(t('fb.open')) + '</span>') +
        '<span class="feedback-meta">' + esc([feedback.by || t('fb.byDefault'), feedback.at].filter(Boolean).join(' · ')) + '</span>' +
      '</div>' +
      (feedback.noteHtml ? '<div class="feedback-note md">' + feedback.noteHtml + '</div>' : '') +
    '</div>';
  }

  function renderFeedbackContent(options) {
    const persisted = options.persisted || [];
    let html = persisted.length
      ? '<div class="feedback-list">' + persisted.map(renderPersistedFeedback).join('') + '</div>'
      : '<div class="empty-inline">' + esc(t('fb.empty')) + '</div>';
    if (options.readonly) {
      html += '<div class="feedback-hint">' + esc(t('fb.archivedReadonly')) + '</div>';
      return html;
    }
    const radioName = 'fb-result-' + options.targetId;
    html +=
      '<form class="feedback-form" data-target-id="' + esc(options.targetId) + '" data-scope="' + esc(options.scope) + '"' +
        (options.scope === 'subtask' ? ' data-task-id="' + esc(options.taskId) + '"' : '') + '>' +
        '<div class="feedback-options">' +
          '<label class="fb-option"><input type="radio" name="' + esc(radioName) + '" value="pass" checked><span>' + esc(t('fb.passOption')) + '</span></label>' +
          '<label class="fb-option"><input type="radio" name="' + esc(radioName) + '" value="bug"><span>' + esc(t('fb.bugOption')) + '</span></label>' +
          '<label class="fb-option"><input type="radio" name="' + esc(radioName) + '" value="reject"><span>' + esc(t('fb.rejectOption')) + '</span></label>' +
        '</div>' +
        '<textarea name="note" rows="2" placeholder="' + esc(t('fb.notePlaceholder')) + '"></textarea>' +
        '<div class="feedback-form-row">' +
          '<input name="by" type="text" placeholder="' + esc(t('fb.byPlaceholder')) + '" value="' + esc(t('fb.byDefault')) + '">' +
          '<button type="submit" class="primary-btn">' + esc(t('fb.submit')) + '</button>' +
        '</div>' +
      '</form>' +
      '<div class="feedback-hint">' + esc(options.hint) + '</div>';
    return html;
  }

  function renderSubtaskFeedbackPanel(task, subtask) {
    const persisted = subtask.feedbacks || [];
    const content = renderFeedbackContent({
      targetId: subtask.id,
      scope: 'subtask',
      taskId: task.id,
      persisted: persisted,
      readonly: task.archived,
      hint: t('fb.subtaskHint'),
    });
    return '<div class="detail-title">' + esc(t('fb.panelTitle')) + '<span class="subtask-summary">' + esc(t('fb.count', { count: persisted.length })) + '</span></div>' + content;
  }

  function renderSubtask(subtask, task) {
    const infoPanelId = 'sub-' + subtask.id + '-info';
    const detailPanelId = 'sub-' + subtask.id + '-detail';
    const feedbackPanelId = 'sub-' + subtask.id + '-feedback';
    const hasInfo = Boolean(subtask.infoHtml);
    const hasDetail = Boolean(subtask.detailHtml);
    const feedbackTotal = (subtask.feedbacks || []).length;
    const chip = subtask.status
      ? '<span class="status-chip ' + statusClass(subtask.status) + '">' + esc(subtask.status) + '</span>'
      : '';
    const infoPanel = hasInfo
      ? '<div class="subtask-panel" id="' + esc(infoPanelId) + '"' + hiddenAttr(infoPanelId) + '>' +
          '<div class="md subtask-meta">' + subtask.infoHtml + '</div>' +
        '</div>'
      : '';
    const detailPanel = hasDetail
      ? '<div class="subtask-panel" id="' + esc(detailPanelId) + '"' + hiddenAttr(detailPanelId) + '>' +
          '<div class="md">' + subtask.detailHtml + '</div>' +
        '</div>'
      : '';
    const feedbackPanel = '<div class="subtask-panel feedback-panel" id="' + esc(feedbackPanelId) + '"' + hiddenAttr(feedbackPanelId) + '>' +
      renderSubtaskFeedbackPanel(task, subtask) +
    '</div>';
    return '<div class="subtask">' +
      '<div class="subtask-head">' +
        '<span class="subtask-id">' + esc(subtask.id) + '</span>' +
        '<span class="subtask-title">' + esc(subtask.title) + '</span>' +
        chip +
        '<span class="subtask-actions">' +
          subtaskToggle(infoPanelId, t('subtask.info'), !hasInfo) +
          subtaskToggle(detailPanelId, t('subtask.detail'), !hasDetail) +
          subtaskToggle(feedbackPanelId, t('fb.panelTitle'), false, feedbackTotal ? String(feedbackTotal) : '') +
        '</span>' +
      '</div>' +
      infoPanel + detailPanel + feedbackPanel +
    '</div>';
  }

  function renderSubtasksPanel(task) {
    const counts = { success: 0, progress: 0, pending: 0, muted: 0 };
    for (const subtask of task.subtasks) {
      const key = statusClass(subtask.status).replace('st-', '');
      counts[key] = (counts[key] || 0) + 1;
    }
    const bits = [];
    if (counts.success) bits.push(t('subtask.verified', { n: counts.success }));
    if (counts.progress) bits.push(t('subtask.done', { n: counts.progress }));
    if (counts.pending) bits.push(t('subtask.pending', { n: counts.pending }));
    if (counts.muted) bits.push(t('subtask.other', { n: counts.muted }));
    const summary = t('subtask.total', { n: task.subtasks.length }) + (bits.length ? ' · ' + bits.join(' / ') : '');
    return '<div class="detail-section">' +
      '<div class="detail-title">' + esc(t('subtask.listTitle')) + '<span class="subtask-summary">' + esc(summary) + '</span></div>' +
      '<div class="subtask-list">' + task.subtasks.map(function (subtask) { return renderSubtask(subtask, task); }).join('') + '</div>' +
    '</div>';
  }

  function renderTaskDetail(task) {
    const parts = [];
    if (task.fields.length) {
      parts.push(
        '<div class="detail-section">' +
          '<div class="fields">' +
            task.fields.map(function (field) {
              return '<div class="field">' +
                '<div class="field-label">' + esc(field.key) + '</div>' +
                '<div class="field-value md">' + field.html + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>'
      );
    }
    for (const block of task.blocks) {
      parts.push(
        '<div class="detail-section">' +
          '<div class="detail-title">' + esc(block.title) + '</div>' +
          '<div class="md">' + block.html + '</div>' +
        '</div>'
      );
    }
    return parts.join('');
  }

  function renderFeedbackPanel(task) {
    const persisted = task.feedbacks || [];
    const willReopen = !task.archived && (task.column === 'done' || task.column === 'verified');
    const content = renderFeedbackContent({
      targetId: task.id,
      scope: 'task',
      taskId: task.id,
      persisted: persisted,
      readonly: task.archived,
      hint: t('fb.taskHint') + (willReopen ? t('fb.taskReopenHint') : ''),
    });
    return '<div class="detail-section">' +
      '<div class="detail-title">' + esc(t('fb.panelTitle')) + '<span class="subtask-summary">' + esc(t('fb.count', { count: persisted.length })) + '</span></div>' +
      content +
    '</div>';
  }

  function renderCard(task, options) {
    const archivedView = Boolean(options && options.archivedView);
    const column = task.column;
    const checked = column === 'done' || column === 'verified';
    const ownerText = task.ownerShort || task.owner || t('card.unassigned');
    const initial = ownerText.trim().charAt(0) || (state.lang === 'en' ? '?' : '任');
    const avatarColor = colorFor(ownerText);
    const dateBadge = task.latestDate
      ? '<span class="tag date-badge db-' + column + '">' + ICON_CALENDAR + '<span>' + esc(dateLabel(task.latestDate)) + '</span></span>'
      : '';
    const archivedTag = task.archived
      ? '<span class="tag tag-soft archive-date">' + esc(t('card.archivedAt', { at: task.archivedAt || '' })) + '</span>'
      : '';
    const subtaskTag = task.subtasks.length
      ? '<span class="tag tag-soft">' + esc(t('card.split', { n: task.subtasks.length })) + '</span>'
      : '';
    const persisted = task.feedbacks || [];
    const openIssues = persisted.filter(function (item) { return item.result !== 'pass' && !item.resolved; }).length;
    let feedbackTag = '';
    if (openIssues > 0) {
      feedbackTag = '<span class="tag fb-bug">' + esc(t('card.feedbackPending', { n: openIssues })) + '</span>';
    } else if (persisted.length) {
      const latestFeedback = persisted[persisted.length - 1];
      feedbackTag = latestFeedback.result === 'pass'
        ? '<span class="tag fb-pass">' + esc(t('card.manualPassed')) + '</span>'
        : '<span class="tag fb-done">' + esc(t('card.feedbackResolved', { label: resultLabel(latestFeedback.result) })) + '</span>';
    }
    const subtaskIssues = task.subtasks.reduce(function (total, subtask) {
      return total + (subtask.feedbacks || []).filter(function (item) {
        return item.result !== 'pass' && !item.resolved;
      }).length;
    }, 0);
    const subtaskFeedbackTag = subtaskIssues > 0
      ? '<span class="tag fb-bug">' + esc(t('card.subtaskFeedbackPending', { n: subtaskIssues })) + '</span>'
      : '';

    const detailId = 'panel-' + task.id + '-detail';
    const subtasksId = 'panel-' + task.id + '-subtasks';
    const feedbackId = 'panel-' + task.id + '-feedback';
    const hasDetail = task.fields.length > 0 || task.blocks.length > 0;
    const hasSubtasks = task.subtasks.length > 0;

    let primaryAction = '';
    if (archivedView) {
      primaryAction = '<button type="button" class="mini-btn" data-unarchive-task="' + esc(task.id) + '">' + esc(t('card.restore')) + '</button>';
    } else {
      primaryAction = '<label class="move-control"><span>' + esc(t('card.moveTo')) + '</span>' +
        '<select class="move-select" data-move-task="' + esc(task.id) + '" aria-label="' + esc(t('card.moveAria', { id: task.id })) + '">' +
          state.data.columns.map(function (option) {
            return '<option value="' + esc(option.key) + '"' + (option.key === column ? ' selected' : '') + '>' + esc(columnLabel(option.key)) + '</option>';
          }).join('') +
        '</select></label>' +
        (column === 'verified'
          ? '<button type="button" class="mini-btn archive-btn" data-archive-task="' + esc(task.id) + '">' + esc(t('card.archive')) + '</button>'
          : '');
    }

    return '<article class="card st-' + column + '" data-task-id="' + esc(task.id) + '" data-done="' + checked + '">' +
      '<div class="card-main">' +
        '<span class="check" aria-hidden="true">' + (checked ? ICON_CHECK : '') + '</span>' +
        '<span class="avatar" style="background:' + avatarColor + '" aria-hidden="true">' + esc(initial) + '</span>' +
        '<div class="card-body">' +
          '<div class="task-head">' +
            '<span class="task-id">' + esc(task.id) + '</span>' +
            '<span class="task-title">' + esc(task.title) + '</span>' +
          '</div>' +
          '<div class="card-meta"><span>' + esc(t('card.owner', { name: ownerText })) + '</span></div>' +
          '<div class="card-tags">' + archivedTag + dateBadge + subtaskTag + feedbackTag + subtaskFeedbackTag + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card-actions">' +
        panelToggle(detailId, t('card.taskDetail'), '', !hasDetail) +
        panelToggle(subtasksId, t('card.subtasks'), hasSubtasks ? String(task.subtasks.length) : '', !hasSubtasks) +
        panelToggle(feedbackId, t('fb.panelTitle'), persisted.length ? String(persisted.length) : '', false) +
        primaryAction +
      '</div>' +
      (hasDetail
        ? '<div class="card-detail" id="' + esc(detailId) + '"' + hiddenAttr(detailId) + '>' + renderTaskDetail(task) + '</div>'
        : '') +
      (hasSubtasks
        ? '<div class="card-detail" id="' + esc(subtasksId) + '"' + hiddenAttr(subtasksId) + '>' + renderSubtasksPanel(task) + '</div>'
        : '') +
      '<div class="card-detail feedback-panel" id="' + esc(feedbackId) + '"' + hiddenAttr(feedbackId) + '>' + renderFeedbackPanel(task) + '</div>' +
    '</article>';
  }

  function render() {
    if (!state.data) return;
    const data = state.data;
    projectNameEl.textContent = data.project.name;
    projectNameEl.title = data.project.key;
    generatedAtEl.textContent = data.generatedAt;
    const archivedTasks = data.tasks.filter(function (task) { return task.archived; });
    document.getElementById('archived-count').textContent = String(archivedTasks.length);
    const toggleBtn = document.getElementById('toggle-archived');
    toggleBtn.classList.toggle('active', state.showArchived);
    toggleBtn.setAttribute('aria-pressed', String(state.showArchived));

    const scrollPositions = {};
    board.querySelectorAll('.column').forEach(function (column) {
      const cards = column.querySelector('.cards');
      if (cards) scrollPositions[column.getAttribute('data-column')] = cards.scrollTop;
    });

    if (state.showArchived) {
      board.className = 'board archive-view';
      const sorted = archivedTasks.slice().sort(function (a, b) {
        return String(b.archivedAt || '').localeCompare(String(a.archivedAt || ''));
      });
      const grid = sorted.length
        ? '<div class="archive-grid">' + sorted.map(function (task) { return renderCard(task, { archivedView: true }); }).join('') + '</div>'
        : '<div class="empty">' + esc(t('board.noArchived')) + '</div>';
      board.innerHTML =
        '<section class="archive-panel">' +
          '<div class="archive-head">' + esc(t('board.archivedHead')) + '<span class="subtask-summary">' + esc(t('board.archivedSummary', { n: sorted.length })) + '</span></div>' +
          '<div class="archive-scroll">' + grid + '</div>' +
        '</section>';
      return;
    }

    board.className = 'board';
    board.innerHTML = data.columns.map(function (column) {
      const tasks = data.tasks.filter(function (task) {
        return !task.archived && task.column === column.key;
      });
      const cards = tasks.length
        ? tasks.map(function (task) { return renderCard(task, { archivedView: false }); }).join('')
        : '<div class="empty">' + esc(t('board.empty')) + '</div>';
      return '<section class="column" data-column="' + column.key + '" style="--accent:' + column.accent + '" title="' + esc(columnSub(column)) + '">' +
        '<div class="col-head">' +
          '<span class="col-dot"></span>' +
          '<span class="col-name">' + esc(columnLabel(column.key)) + '</span>' +
          '<span class="col-count">· ' + tasks.length + '</span>' +
          '<span class="col-arrow">›</span>' +
        '</div>' +
        '<div class="cards">' + cards + '</div>' +
      '</section>';
    }).join('');
    board.querySelectorAll('.column').forEach(function (column) {
      const cards = column.querySelector('.cards');
      const top = scrollPositions[column.getAttribute('data-column')];
      if (cards && top) cards.scrollTop = top;
    });
  }

  function updateChrome() {
    const admin = isAdmin();
    const adminMode = admin && state.auth.view === 'admin';
    board.hidden = adminMode;
    adminView.hidden = !adminMode;
    adminConsoleBtn.hidden = !admin || adminMode;
    projectSelect.hidden = !admin || adminMode || !state.adminProjects.length;
    if (liveWrapEl) liveWrapEl.hidden = adminMode;
    document.querySelectorAll('.board-only').forEach(function (element) {
      element.hidden = adminMode;
    });
    if (admin) {
      projectSelect.innerHTML = state.adminProjects.map(function (project) {
        return '<option value="' + esc(project.key) + '"' + (project.key === state.auth.projectKey ? ' selected' : '') + '>' +
          esc(project.name) + '（' + esc(project.key) + '）</option>';
      }).join('');
      projectSelect.value = state.auth.projectKey || '';
    }
    if (adminMode) {
      scopeLabel.textContent = t('brand.scopeAdmin');
      projectNameEl.textContent = state.auth.username || 'admin';
      projectNameEl.title = '';
      if (updatedWrapEl) updatedWrapEl.hidden = true;
      return;
    }
    if (updatedWrapEl) updatedWrapEl.hidden = false;
    scopeLabel.textContent = t('brand.scopeProject');
    if (state.data) {
      projectNameEl.textContent = state.data.project.name;
      projectNameEl.title = state.data.project.key;
      generatedAtEl.textContent = state.data.generatedAt;
    }
  }

  function renderAdmin() {
    const projects = state.adminProjects;
    const tokens = state.adminTokens;
    adminProjectCount.textContent = t('admin.projectCount', { n: projects.length });
    adminTokenCount.textContent = t('admin.tokenCount', {
      total: tokens.length,
      active: tokens.filter(function (token) { return !token.revoked; }).length,
    });

    adminProjectsEl.innerHTML = projects.length
      ? '<table class="admin-table"><thead><tr>' +
          '<th>' + esc(t('admin.thProjectName')) + '</th><th>' + esc(t('admin.thProjectKey')) + '</th><th>' +
          esc(t('admin.thTokenCount')) + '</th><th>' + esc(t('admin.thCreatedAt')) + '</th><th>' + esc(t('admin.thActions')) + '</th>' +
        '</tr></thead><tbody>' +
        projects.map(function (project) {
          return '<tr>' +
            '<td>' + esc(project.name) + '</td>' +
            '<td><code>' + esc(project.key) + '</code></td>' +
            '<td>' + esc(String(project.tokenCount ?? 0)) + '</td>' +
            '<td>' + esc(project.createdAt || '') + '</td>' +
            '<td class="admin-actions-cell">' +
              '<button type="button" class="mini-btn" data-view-project="' + esc(project.key) + '">' + esc(t('admin.viewBoard')) + '</button>' +
              '<button type="button" class="mini-btn" data-token-project="' + esc(project.key) + '">' + esc(t('admin.genToken')) + '</button>' +
              '<button type="button" class="mini-btn danger" data-delete-project="' + esc(project.key) + '">' + esc(t('admin.delete')) + '</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table>'
      : '<div class="empty">' + esc(t('admin.emptyProjects')) + '</div>';

    adminTokensEl.innerHTML = tokens.length
      ? '<table class="admin-table"><thead><tr>' +
          '<th>' + esc(t('admin.thProject')) + '</th><th>' + esc(t('admin.thTokenId')) + '</th><th>' +
          esc(t('admin.thLabel')) + '</th><th>' + esc(t('admin.thRole')) + '</th><th>' + esc(t('admin.thStatus')) +
          '</th><th>' + esc(t('admin.thLastUsed')) + '</th><th>' + esc(t('admin.thCreatedAt')) + '</th><th>' +
          esc(t('admin.thActions')) + '</th>' +
        '</tr></thead><tbody>' +
        tokens.map(function (token) {
          const revoked = token.revoked;
          return '<tr class="' + (revoked ? 'admin-row-revoked' : '') + '">' +
            '<td>' + esc(token.projectName) + ' <code>' + esc(token.projectKey) + '</code></td>' +
            '<td><code>' + esc(token.id) + '</code></td>' +
            '<td>' + esc(token.label || '-') + '</td>' +
            '<td>' + esc(token.role === 'readonly' ? t('admin.roleReadonly') : t('admin.roleWrite')) + '</td>' +
            '<td>' + (revoked
              ? '<span class="admin-badge revoked">' + esc(t('admin.badgeRevoked')) + '</span>'
              : '<span class="admin-badge active">' + esc(t('admin.badgeActive')) + '</span>') + '</td>' +
            '<td>' + esc(token.lastUsedAt || t('admin.never')) + '</td>' +
            '<td>' + esc(token.createdAt || '') + '</td>' +
            '<td class="admin-actions-cell">' +
              (revoked ? '' : '<button type="button" class="mini-btn danger" data-revoke-token="' + esc(token.id) + '">' + esc(t('admin.revoke')) + '</button>') +
              '<button type="button" class="mini-btn danger" data-delete-token="' + esc(token.id) + '">' + esc(t('admin.delete')) + '</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table>'
      : '<div class="empty">' + esc(t('admin.emptyTokens')) + '</div>';
  }

  function openProjectModal() {
    projectForm.reset();
    projectModal.hidden = false;
    const nameInput = projectForm.querySelector('[name="name"]');
    if (nameInput) setTimeout(function () { nameInput.focus(); }, 0);
  }

  function closeProjectModal() {
    projectModal.hidden = true;
  }

  function openTokenModal(projectKey) {
    if (!state.adminProjects.length) {
      showToast(t('msg.createProjectFirst'));
      return;
    }
    tokenForm.reset();
    const select = tokenForm.querySelector('[name="project"]');
    select.innerHTML = state.adminProjects.map(function (project) {
      return '<option value="' + esc(project.key) + '">' + esc(project.name) + '（' + esc(project.key) + '）</option>';
    }).join('');
    if (projectKey) select.value = projectKey;
    tokenModal.hidden = false;
    const labelInput = tokenForm.querySelector('[name="label"]');
    if (labelInput) setTimeout(function () { labelInput.focus(); }, 0);
  }

  function closeTokenModal() {
    tokenModal.hidden = true;
  }

  function closeTokenResultModal() {
    tokenResultModal.hidden = true;
    tokenResultContent.innerHTML = '';
    state.tokenResult = null;
  }

  function showTokenResult(token) {
    state.tokenResult = token;
    const origin = window.location.origin;
    const saved = readStoredIde();
    const optionsHtml = IDE_PRESETS.map(function (preset) {
      return '<option value="' + esc(preset.id) + '">' + esc(ideLabel(preset)) + '</option>';
    }).join('');
    const initialPath = saved.path || '.codebuddy/skills';
    const initialCommands = buildInstallCommands(origin, token.token, initialPath, false);
    const roleText = token.role === 'readonly' ? t('admin.roleReadonly') : t('admin.roleWrite');
    tokenResultContent.innerHTML =
      '<div class="token-result">' +
        '<p class="token-result-tip">' + esc(t('tokenResult.tip')) + '</p>' +
        '<div class="token-result-block">' +
          '<div class="token-result-label">' + esc(t('tokenResult.project')) + '</div>' +
          '<div class="token-result-value">' + esc(token.projectName) + '（' + esc(token.projectKey) + '）· ' + esc(roleText) + '</div>' +
        '</div>' +
        '<div class="token-result-block">' +
          '<div class="token-result-label">' + esc(t('tokenResult.token')) + '</div>' +
          '<div class="token-result-row"><code class="token-plain">' + esc(token.token) + '</code>' +
            '<button type="button" class="mini-btn" data-copy="' + esc(token.token) + '">' + esc(t('tokenResult.copy')) + '</button></div>' +
        '</div>' +
        '<div class="token-result-block">' +
          '<div class="token-result-label">' + esc(t('tokenResult.installTitle')) + '</div>' +
          '<div class="install-config-row">' +
            '<label class="install-field"><span>' + esc(t('tokenResult.ideLabel')) + '</span>' +
              '<select id="token-ide-select">' + optionsHtml + '</select></label>' +
            '<label class="install-field install-path-field"><span>' + esc(t('tokenResult.pathLabel')) + '</span>' +
              '<input id="token-skill-path" type="text" value="' + esc(initialPath) + '" placeholder="' + esc(t('tokenResult.pathPlaceholder')) + '"></label>' +
          '</div>' +
          '<div class="token-result-path-hint">' + esc(t('tokenResult.pathHint')) + '</div>' +
          '<label class="option-check"><input id="token-inject-agent" type="checkbox"><span>' +
            esc(t('tokenResult.injectOption')) + '</span></label>' +
          '<div class="token-result-path-hint">' + esc(t('tokenResult.injectHint')) + '</div>' +
          '<pre class="install-code" id="token-install-command">' + esc(initialCommands) + '</pre>' +
          '<div class="token-result-actions"><button type="button" class="mini-btn" id="token-copy-command" data-copy="' + esc(initialCommands) + '">' +
            esc(t('tokenResult.copyInstall')) + '</button></div>' +
        '</div>' +
        '<div class="token-result-hint" id="token-result-hint"></div>' +
      '</div>';
    const select = tokenResultContent.querySelector('#token-ide-select');
    const input = tokenResultContent.querySelector('#token-skill-path');
    const injectCheckbox = tokenResultContent.querySelector('#token-inject-agent');
    const pre = tokenResultContent.querySelector('#token-install-command');
    const copyBtn = tokenResultContent.querySelector('#token-copy-command');
    const hintEl = tokenResultContent.querySelector('#token-result-hint');
    select.value = saved.id;
    function refreshInstall() {
      const rawPath = input.value.trim();
      const skillPath = rawPath || '.codebuddy/skills';
      storeIde(select.value, rawPath);
      const commands = buildInstallCommands(origin, token.token, skillPath, injectCheckbox.checked);
      pre.textContent = commands;
      copyBtn.setAttribute('data-copy', commands);
      const displayPath = skillPath.replace(/\/+$/, '') + '/task-board/';
      hintEl.innerHTML =
        esc(t('tokenResult.extractHintBefore')) + ' <code>' + esc(displayPath) + '</code> ' +
        esc(t('tokenResult.extractHintAfter')) + ' <a href="/install" target="_blank" rel="noopener">' +
        esc(t('tokenResult.installGuide')) + '</a>' + esc(t('tokenResult.orDirect')) +
        ' <a href="/download/task-board-skill.zip">' + esc(t('tokenResult.downloadZip')) + '</a>.';
    }
    select.addEventListener('change', function () {
      const preset = IDE_PRESETS.find(function (item) { return item.id === select.value; });
      if (preset && preset.dir) {
        input.value = preset.dir;
      } else if (preset) {
        input.value = '';
        input.focus();
      }
      refreshInstall();
    });
    input.addEventListener('input', refreshInstall);
    injectCheckbox.addEventListener('change', refreshInstall);
    refreshInstall();
    tokenResultModal.hidden = false;
  }

  function closeAllModals() {
    closeTaskModal();
    closeProjectModal();
    closeTokenModal();
    closeTokenResultModal();
  }

  function togglePanel(button) {
    const panelId = button.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel || button.disabled) return;
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (open) state.openPanels.add(panelId);
    else state.openPanels.delete(panelId);
  }

  function setAllPanels(open) {
    board.querySelectorAll('[data-toggle="panel"]').forEach(function (button) {
      if (button.disabled) return;
      const panelId = button.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      button.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      if (open) state.openPanels.add(panelId);
      else state.openPanels.delete(panelId);
    });
  }

  function showToast(message) {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  function handleActionError(error) {
    if (error.status === 401) {
      handleUnauthorized();
      return;
    }
    showToast(error.message);
  }

  async function moveTask(taskId, column) {
    const label = columnLabel(column);
    try {
      const json = await api('POST', '/api/tasks/' + encodeURIComponent(taskId) + '/move', {
        column: column,
        by: t('fb.byDefault'),
      });
      applyState(json);
      showToast(t('msg.moved', { label: label }));
    } catch (error) {
      handleActionError(error);
      render();
    }
  }

  async function archiveTask(taskId) {
    try {
      const json = await api('POST', '/api/tasks/' + encodeURIComponent(taskId) + '/archive', {});
      applyState(json);
      showToast(t('msg.archived', { id: taskId }));
    } catch (error) {
      handleActionError(error);
    }
  }

  async function unarchiveTask(taskId) {
    try {
      const json = await api('POST', '/api/tasks/' + encodeURIComponent(taskId) + '/unarchive', {});
      applyState(json);
      showToast(t('msg.restored', { id: taskId }));
    } catch (error) {
      handleActionError(error);
    }
  }

  async function submitFeedback(form) {
    const targetId = form.getAttribute('data-target-id');
    const resultInput = form.querySelector('input[type="radio"]:checked');
    const result = resultInput ? resultInput.value : 'pass';
    const noteField = form.querySelector('[name="note"]');
    const note = noteField ? noteField.value.trim() : '';
    const byField = form.querySelector('[name="by"]');
    const by = (byField && byField.value.trim()) || t('fb.byDefault');
    if (result !== 'pass' && !note) {
      showToast(t('msg.feedbackRequired'));
      if (noteField) noteField.focus();
      return;
    }
    try {
      const json = await api('POST', '/api/feedback', {
        targetId: targetId,
        result: result,
        note: note,
        by: by,
      });
      applyState(json);
      showToast(json.reopened ? t('msg.feedbackReopened') : t('msg.feedbackSubmitted'));
    } catch (error) {
      handleActionError(error);
    }
  }

  function openTaskModal() {
    taskForm.reset();
    taskModal.hidden = false;
    const titleInput = taskForm.querySelector('[name="title"]');
    if (titleInput) setTimeout(function () { titleInput.focus(); }, 0);
  }

  function closeTaskModal() {
    taskModal.hidden = true;
  }

  async function submitTaskForm() {
    const formData = new FormData(taskForm);
    const title = String(formData.get('title') || '').trim();
    if (!title) {
      showToast(t('msg.titleRequired'));
      return;
    }
    try {
      const json = await api('POST', '/api/tasks', {
        title: title,
        source: String(formData.get('source') || '').trim(),
        accept: String(formData.get('accept') || '').trim(),
        owner: String(formData.get('owner') || '').trim(),
        column: String(formData.get('column') || 'todo'),
      });
      applyState(json);
      closeTaskModal();
      showToast(t('msg.taskAdded', { id: json.taskId || '' }));
    } catch (error) {
      handleActionError(error);
    }
  }

  async function submitProjectForm() {
    const formData = new FormData(projectForm);
    const name = String(formData.get('name') || '').trim();
    const key = String(formData.get('key') || '').trim();
    if (!name) {
      showToast(t('msg.projectNameRequired'));
      return;
    }
    try {
      const result = await api('POST', '/api/admin/projects', { name: name, key: key });
      closeProjectModal();
      await refreshAdminView();
      showToast(t('msg.projectCreated', { name: result.project.name }));
      openTokenModal(result.project.key);
    } catch (error) {
      handleActionError(error);
    }
  }

  async function submitTokenForm() {
    const formData = new FormData(tokenForm);
    const projectKey = String(formData.get('project') || '').trim();
    if (!projectKey) {
      showToast(t('msg.projectRequired'));
      return;
    }
    try {
      const result = await api('POST', '/api/admin/projects/' + encodeURIComponent(projectKey) + '/tokens', {
        label: String(formData.get('label') || '').trim(),
        role: String(formData.get('role') || 'write'),
      });
      closeTokenModal();
      await refreshAdminView();
      showTokenResult(result.token);
    } catch (error) {
      handleActionError(error);
    }
  }

  async function revokeAdminToken(tokenId) {
    if (!window.confirm(t('msg.revokeConfirm', { id: tokenId }))) return;
    try {
      await api('POST', '/api/admin/tokens/' + encodeURIComponent(tokenId) + '/revoke', {});
      await refreshAdminView();
      showToast(t('msg.revoked', { id: tokenId }));
    } catch (error) {
      handleActionError(error);
    }
  }

  async function deleteAdminToken(tokenId) {
    if (!window.confirm(t('msg.deleteTokenConfirm', { id: tokenId }))) return;
    try {
      await api('DELETE', '/api/admin/tokens/' + encodeURIComponent(tokenId));
      await refreshAdminView();
      showToast(t('msg.tokenDeleted', { id: tokenId }));
    } catch (error) {
      handleActionError(error);
    }
  }

  async function deleteAdminProject(projectKey) {
    const project = state.adminProjects.find(function (item) { return item.key === projectKey; });
    const label = project ? project.name + '（' + projectKey + '）' : projectKey;
    if (!window.confirm(t('msg.deleteProjectConfirm', { label: label }))) return;
    try {
      await api('DELETE', '/api/admin/projects/' + encodeURIComponent(projectKey));
      if (state.data && state.data.project && state.data.project.key === projectKey) state.data = null;
      await refreshAdminView();
      showToast(t('msg.projectDeleted', { label: label }));
    } catch (error) {
      handleActionError(error);
    }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(t('msg.copied'));
        return;
      }
    } catch (error) {
      /* 继续尝试兼容复制方式 */
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(t(ok ? 'msg.copied' : 'msg.copyFailed'));
    } catch (error) {
      showToast(t('msg.copyFailed'));
    }
  }

  adminLoginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const username = loginUsername.value.trim();
    const password = loginPassword.value;
    if (!username || !password) {
      adminLoginError.textContent = t('msg.adminCredentialsRequired');
      return;
    }
    adminLoginError.textContent = '';
    try {
      const result = await request('POST', '/api/admin/login', { username: username, password: password }, '');
      state.auth = {
        mode: 'admin',
        token: result.token,
        username: result.username || username,
        projectKey: '',
        view: 'admin',
      };
      storeAuth();
      await openAdminConsole();
    } catch (error) {
      state.auth = emptyAuth();
      storeAuth();
      adminLoginError.textContent = error.message;
      loginPassword.focus();
    }
  });

  tokenLoginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const token = loginToken.value.trim();
    if (!token) {
      loginError.textContent = t('msg.tokenRequired');
      return;
    }
    loginError.textContent = '';
    try {
      const json = await request('GET', '/api/state', undefined, token);
      state.auth = { mode: 'project', token: token, username: '', projectKey: '', view: 'board' };
      storeAuth();
      applyState(json);
      updateChrome();
      showApp();
      connectEventStream();
    } catch (error) {
      state.auth = emptyAuth();
      storeAuth();
      loginError.textContent = error.message;
      loginToken.focus();
    }
  });

  document.querySelectorAll('[data-login-tab]').forEach(function (button) {
    button.addEventListener('click', function () {
      setLoginTab(button.getAttribute('data-login-tab'));
    });
  });

  document.querySelectorAll('[data-lang-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      setLanguage(state.lang === 'en' ? 'zh' : 'en');
      adminLoginError.textContent = '';
      loginError.textContent = '';
    });
  });

  document.getElementById('logout-btn').addEventListener('click', function () {
    const admin = isAdmin();
    const token = state.auth.token;
    resetAuth('', admin ? 'admin' : 'project');
    if (admin && token) {
      request('POST', '/api/admin/logout', {}, token).catch(function () {});
    }
  });

  adminConsoleBtn.addEventListener('click', openAdminConsole);
  document.getElementById('admin-view-board-btn').addEventListener('click', function () {
    enterProjectBoard(state.auth.projectKey);
  });
  document.getElementById('new-project-btn').addEventListener('click', openProjectModal);
  document.getElementById('new-token-btn').addEventListener('click', function () {
    openTokenModal(state.auth.projectKey);
  });
  projectSelect.addEventListener('change', function () {
    enterProjectBoard(projectSelect.value);
  });

  projectModal.addEventListener('click', function (event) {
    if (event.target === projectModal) closeProjectModal();
  });
  document.getElementById('project-modal-close').addEventListener('click', closeProjectModal);
  document.getElementById('project-form-cancel').addEventListener('click', closeProjectModal);
  projectForm.addEventListener('submit', function (event) {
    event.preventDefault();
    submitProjectForm();
  });

  tokenModal.addEventListener('click', function (event) {
    if (event.target === tokenModal) closeTokenModal();
  });
  document.getElementById('token-modal-close').addEventListener('click', closeTokenModal);
  document.getElementById('token-form-cancel').addEventListener('click', closeTokenModal);
  tokenForm.addEventListener('submit', function (event) {
    event.preventDefault();
    submitTokenForm();
  });

  tokenResultModal.addEventListener('click', function (event) {
    if (event.target === tokenResultModal) closeTokenResultModal();
  });
  document.getElementById('token-result-close').addEventListener('click', closeTokenResultModal);
  document.getElementById('token-result-done').addEventListener('click', closeTokenResultModal);

  adminView.addEventListener('click', function (event) {
    const viewBtn = event.target.closest('[data-view-project]');
    if (viewBtn) {
      enterProjectBoard(viewBtn.getAttribute('data-view-project'));
      return;
    }
    const tokenBtn = event.target.closest('[data-token-project]');
    if (tokenBtn) {
      openTokenModal(tokenBtn.getAttribute('data-token-project'));
      return;
    }
    const projectDeleteBtn = event.target.closest('[data-delete-project]');
    if (projectDeleteBtn) {
      deleteAdminProject(projectDeleteBtn.getAttribute('data-delete-project'));
      return;
    }
    const revokeBtn = event.target.closest('[data-revoke-token]');
    if (revokeBtn) {
      revokeAdminToken(revokeBtn.getAttribute('data-revoke-token'));
      return;
    }
    const deleteBtn = event.target.closest('[data-delete-token]');
    if (deleteBtn) {
      deleteAdminToken(deleteBtn.getAttribute('data-delete-token'));
    }
  });

  document.addEventListener('click', function (event) {
    const copyBtn = event.target.closest('[data-copy]');
    if (copyBtn) copyText(copyBtn.getAttribute('data-copy'));
  });

  document.getElementById('add-task').addEventListener('click', openTaskModal);
  document.getElementById('task-modal-close').addEventListener('click', closeTaskModal);
  document.getElementById('task-form-cancel').addEventListener('click', closeTaskModal);
  taskModal.addEventListener('click', function (event) {
    if (event.target === taskModal) closeTaskModal();
  });
  taskForm.addEventListener('submit', function (event) {
    event.preventDefault();
    submitTaskForm();
  });

  document.getElementById('toggle-archived').addEventListener('click', function () {
    state.showArchived = !state.showArchived;
    render();
  });
  document.getElementById('expand-all').addEventListener('click', function () {
    setAllPanels(true);
  });
  document.getElementById('collapse-all').addEventListener('click', function () {
    setAllPanels(false);
  });

  board.addEventListener('click', function (event) {
    const toggle = event.target.closest('[data-toggle="panel"]');
    if (toggle) {
      togglePanel(toggle);
      return;
    }
    const archiveBtn = event.target.closest('[data-archive-task]');
    if (archiveBtn) {
      archiveTask(archiveBtn.getAttribute('data-archive-task'));
      return;
    }
    const unarchiveBtn = event.target.closest('[data-unarchive-task]');
    if (unarchiveBtn) {
      unarchiveTask(unarchiveBtn.getAttribute('data-unarchive-task'));
    }
  });

  board.addEventListener('change', function (event) {
    const select = event.target.closest('[data-move-task]');
    if (!select) return;
    moveTask(select.getAttribute('data-move-task'), select.value);
  });

  board.addEventListener('submit', function (event) {
    const form = event.target.closest('.feedback-form');
    if (!form) return;
    event.preventDefault();
    submitFeedback(form);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeAllModals();
  });

  applyI18n();
  if (!state.auth.token) showLogin('');
  else loadState();
})();
