(function () {
  const LANG_KEY = 'task-board:lang';
  const IDE_KEY = 'task-board:ide';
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
      'install.title': '安装任务看板 Skill',
      'install.subtitle': '纯 Skill 目录，解压到任意 IDE 的 skills 目录即可使用',
      'install.back': '返回看板',
      'install.whyTitle': '为什么不是 npm install？',
      'install.whyHtml': '下载的是纯 Skill 压缩包：解压后只有 <code>task-board/</code> 目录，包含 <code>SKILL.md</code>、<code>scripts/cli.mjs</code>、<code>references/</code>、<code>templates/</code> 四个文件，不依赖 npm，不会生成 <code>node_modules</code>，也不会把服务端源码放进项目。客户端脚本仅依赖 Node.js &gt;= 18，放到任何支持 Skills 的 IDE 中都能直接使用。',
      'install.step1': '下载并放入 IDE 的 Skills 目录',
      'install.downloadBtn': '下载 task-board-skill.zip',
      'install.downloadReady': '当前版本 {version} · 解压即得 task-board/ 纯 Skill 目录',
      'install.downloadUnavailable': '服务端暂未放置 Skill 压缩包，请手动复制仓库中的 skills/task-board/ 目录。',
      'install.downloadError': '无法读取服务端安装信息，请手动复制仓库中的 skills/task-board/ 目录。',
      'install.ideLabel': '常用 IDE 编辑器',
      'install.pathLabel': 'Skills 安装目录（支持自定义路径）',
      'install.pathPlaceholder': '例如 .codebuddy/skills 或 ~/.claude/skills',
      'install.pathHint': '路径相对项目根目录；也可填写绝对路径或 ~/ 开头的用户级目录。选择预设编辑器会自动填入推荐目录，也可直接编辑为自定义路径。',
      'install.step1Lead': '在项目根目录执行以下命令，会自动解压到 <code>{path}/task-board/</code>：',
      'install.copy': '复制',
      'install.copied': '已复制',
      'install.copyFailed': '复制失败',
      'install.structureLead': '解压后的目录结构（确保 <code>SKILL.md</code> 直接位于 <code>task-board/</code> 下）：',
      'install.commonDirsLead': '常见 IDE 的 Skills 目录（项目级或用户级均可，选择上面的编辑器可自动填入可直接使用的命令）：',
      'install.commonDirsHtml': '<li>CodeBuddy：<code>.codebuddy/skills/</code> 或 <code>~/.codebuddy/skills/</code></li><li>Claude Code：<code>.claude/skills/</code> 或 <code>~/.claude/skills/</code></li><li>Cursor / Windsurf / GitHub Copilot：<code>.cursor/skills/</code>、<code>.windsurf/skills/</code>、<code>.github/skills/</code></li><li>通用 Agent Skills：<code>.agents/skills/</code> 等</li>',
      'install.manualLead': '也可以直接把仓库中的 <code>skills/task-board/</code> 整个目录复制到对应 skills 目录，效果相同。',
      'install.step2': '配置服务地址与令牌',
      'install.originLead': '当前服务地址：',
      'install.tokenLeadHtml': '。令牌在管理员登录后的「管理后台」创建项目/令牌时获取，令牌明文只显示一次，<strong>不要提交到仓库或 AGENT.md</strong>。',
      'install.pathExampleNote': '以下命令使用上方选择的 Skills 目录 <code>{path}/task-board/</code>，切换编辑器或修改路径后会自动更新。',
      'install.projectConfigBody': '<strong>项目级配置</strong>（写入项目内 Skill 目录下的 <code>{path}/task-board/config.json</code>，权限 600，并自动在该目录生成 <code>.gitignore</code> 防止令牌提交，不再额外创建 <code>.task-board</code> 文件夹；若 Skill 安装在项目外，则写入项目 <code>.task-board/config.json</code>）：',
      'install.envBodyHtml': '<strong>环境变量方式</strong>（适合 CI / Agent 运行环境）：',
      'install.configNoteHtml': '查看当前生效配置：<code>{cli} config</code>；清除当前项目配置加 <code>--clear</code>；如需保存为用户级全局默认配置（<code>~/.task-board/config.json</code>）可加 <code>--global</code>。',
      'install.step3': '验证连接（AGENT.md 注入可选）',
      'install.injectOption': '同时向项目 AGENT.md 注入工作流规则（可选，默认关闭）',
      'install.injectHint': '默认只写入连接配置，不修改 AGENT.md，避免所有 AI 对话都自动创建任务；需要时再勾选或在项目内手动运行 inject。',
      'install.verifyLead': '验证连接并录入第一条任务：',
      'install.exampleTask': '示例任务',
      'install.exampleSource': '用户口述',
      'install.exampleAccept': '接口返回 200',
      'install.step4': '常用命令速查',
      'install.aliasLead': '如觉得命令较长，可在当前终端设置别名：',
      'install.aliasNoteHtml': '之后即可用 <code>tb</code> 代替（AI Agent 读取 Skill 后会直接使用脚本完整路径）：',
      'install.usageCommands': 'tb list\ntb add --title "新增登录接口" --source "用户口述" --accept "接口返回 200"\ntb move T-001 doing --owner "主 Agent"\ntb move T-001 verified --owner "主 Agent"\ntb update T-001 --field "改动文件=@changes.md"\ntb feedback T-001 --result bug --note "点击提交无响应" --by "人工"\ntb archive T-001\ntb show T-001',
      'install.footerSync': '数据存储于服务端 SQLite · 支持 SSE 实时推送 · 支持中英双语',
      'ide.agents': 'Agent Skills（通用）',
      'ide.custom': '自定义路径…',
    },
    en: {
      'install.title': 'Install Task Board Skill',
      'install.subtitle': 'Pure skill folder; unzip into any IDE skills directory',
      'install.back': 'Back to Board',
      'install.whyTitle': 'Why not npm install?',
      'install.whyHtml': 'This is a pure Skill zip: after extraction it only contains the <code>task-board/</code> folder with four files: <code>SKILL.md</code>, <code>scripts/cli.mjs</code>, <code>references/</code>, and <code>templates/</code>. No npm dependency, no <code>node_modules</code>, and no server source in your project. The client script only needs Node.js &gt;= 18 and works in any IDE that supports Skills.',
      'install.step1': 'Download and place into your IDE Skills directory',
      'install.downloadBtn': 'Download task-board-skill.zip',
      'install.downloadReady': 'Version {version} · unzips to a clean task-board/ skill folder',
      'install.downloadUnavailable': 'Skill zip is not bundled on the server. Please copy skills/task-board/ from the repository.',
      'install.downloadError': 'Cannot read server install info. Please copy skills/task-board/ from the repository.',
      'install.ideLabel': 'Common IDE Editor',
      'install.pathLabel': 'Skills Directory (custom path supported)',
      'install.pathPlaceholder': 'e.g. .codebuddy/skills or ~/.claude/skills',
      'install.pathHint': 'Relative to project root; absolute paths or ~/ user-level paths are also supported. Choosing a preset fills the recommended directory; you can also edit it as a custom path.',
      'install.step1Lead': 'Run the following in the project root to extract to <code>{path}/task-board/</code>:',
      'install.copy': 'Copy',
      'install.copied': 'Copied',
      'install.copyFailed': 'Copy failed',
      'install.structureLead': 'Directory structure after extraction (make sure <code>SKILL.md</code> is directly inside <code>task-board/</code>):',
      'install.commonDirsLead': 'Common IDE Skills directories (project-level or user-level; selecting an editor above fills in commands you can use directly):',
      'install.commonDirsHtml': '<li>CodeBuddy: <code>.codebuddy/skills/</code> or <code>~/.codebuddy/skills/</code></li><li>Claude Code: <code>.claude/skills/</code> or <code>~/.claude/skills/</code></li><li>Cursor / Windsurf / GitHub Copilot: <code>.cursor/skills/</code>, <code>.windsurf/skills/</code>, <code>.github/skills/</code></li><li>Generic Agent Skills: <code>.agents/skills/</code>, etc.</li>',
      'install.manualLead': 'You can also copy the whole <code>skills/task-board/</code> directory from the repository into your IDE skills directory; the result is the same.',
      'install.step2': 'Configure Server URL and Token',
      'install.originLead': 'Current server URL: ',
      'install.tokenLeadHtml': '. Get a token in Admin Console after admin sign-in; plaintext is shown only once. <strong>Never commit it to the repository or AGENT.md.</strong>',
      'install.pathExampleNote': 'Commands below use the Skills directory selected above: <code>{path}/task-board/</code>. They update automatically when you switch editors or edit the path.',
      'install.projectConfigBody': '<strong>Project-level config</strong> (written to <code>{path}/task-board/config.json</code> inside the project skill directory, mode 600, with an auto-generated <code>.gitignore</code> in that directory to avoid committing the token; no extra <code>.task-board</code> folder is created. If the skill is installed outside the project, config goes to <code>.task-board/config.json</code> in the project):',
      'install.envBodyHtml': '<strong>Environment variables</strong> (for CI / Agent environments):',
      'install.configNoteHtml': 'Show effective config: <code>{cli} config</code>; clear project config with <code>--clear</code>; save a user-level default (<code>~/.task-board/config.json</code>) with <code>--global</code>.',
      'install.step3': 'Verify Connection (optional AGENT.md injection)',
      'install.injectOption': 'Also inject workflow rules into project AGENT.md (optional, off by default)',
      'install.injectHint': 'By default only connection config is written and AGENT.md is untouched, so not every AI conversation creates tasks. Enable this option or run inject manually when needed.',
      'install.verifyLead': 'Verify the connection and add your first task:',
      'install.exampleTask': 'Example task',
      'install.exampleSource': 'User request',
      'install.exampleAccept': 'API returns 200',
      'install.step4': 'Command Cheat Sheet',
      'install.aliasLead': 'Set an alias in your terminal to shorten commands:',
      'install.aliasNoteHtml': 'Then use <code>tb</code> instead (AI Agents read the Skill and use the full script path directly):',
      'install.usageCommands': 'tb list\ntb add --title "Add login API" --source "User request" --accept "API returns 200"\ntb move T-001 doing --owner "Main Agent"\ntb move T-001 verified --owner "Main Agent"\ntb update T-001 --field "Changes=@changes.md"\ntb feedback T-001 --result bug --note "Submit button not responding" --by "Manual"\ntb archive T-001\ntb show T-001',
      'install.footerSync': 'Stored in server SQLite · SSE live updates · Chinese/English UI',
      'ide.agents': 'Agent Skills (generic)',
      'ide.custom': 'Custom path…',
    },
  };

  const state = {
    lang: readStoredLang(),
    origin: window.location.origin,
    version: '',
    skillZipAvailable: false,
    skillZipPath: '/download/task-board-skill.zip',
    infoLoaded: false,
    ide: readStoredIde(),
  };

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

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function skillDir() {
    return String(state.ide.path || '').trim() || '.codebuddy/skills';
  }

  function skillCli() {
    return 'node ' + shellQuotePath(skillDir()) + '/task-board/scripts/cli.mjs';
  }

  function setText(id, text) {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
  }

  function setHtml(id, html) {
    const element = document.getElementById(id);
    if (element) element.innerHTML = html;
  }

  function ideLabel(preset) {
    return preset.labelKey ? t(preset.labelKey) : preset.label;
  }

  function renderIdeSelect() {
    const select = document.getElementById('skill-target-select');
    if (!select) return;
    select.innerHTML = IDE_PRESETS.map(function (preset) {
      return '<option value="' + esc(preset.id) + '">' + esc(ideLabel(preset)) + '</option>';
    }).join('');
    select.value = state.ide.id;
    const input = document.getElementById('skill-target-path');
    if (input && document.activeElement !== input) input.value = state.ide.path;
  }

  function updateDownloadState() {
    const link = document.getElementById('download-link');
    const status = document.getElementById('download-state');
    if (!link || !status) return;
    if (!state.infoLoaded && state.skillZipAvailable) {
      status.textContent = '';
      return;
    }
    if (state.skillZipAvailable) {
      link.hidden = false;
      link.href = state.skillZipPath || '/download/task-board-skill.zip';
      link.setAttribute('download', 'task-board-skill.zip');
      status.textContent = t('install.downloadReady', { version: state.version || '' });
    } else {
      link.hidden = true;
      status.textContent = state.infoLoaded ? t('install.downloadUnavailable') : t('install.downloadError');
    }
  }

  function applyI18n() {
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    document.title = t('install.title') + ' · www.yyhouc.com';
    const vars = { path: esc(skillDir().replace(/\/+$/, '')), cli: esc(skillCli()) };
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      element.textContent = t(element.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (element) {
      element.setAttribute('placeholder', t(element.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (element) {
      element.innerHTML = t(element.getAttribute('data-i18n-html'), vars);
    });
    document.querySelectorAll('[data-lang-toggle]').forEach(function (button) {
      button.textContent = state.lang === 'en' ? '中文' : 'EN';
    });
    setText('origin-text', state.origin);
    updateDownloadState();
  }

  function updateCommands() {
    const origin = state.origin;
    const cli = skillCli();
    const dir = shellQuotePath(skillDir());
    setText(
      'cmd-zip',
      'curl -fsSL ' + origin + '/download/task-board-skill.zip -o task-board-skill.zip && mkdir -p ' + dir +
        ' && unzip -o task-board-skill.zip -d ' + dir,
    );
    setText('cmd-config', cli + ' config --url ' + origin + ' --token tb_xxx');
    setText('cmd-env', 'export TASK_BOARD_URL=' + origin + '\nexport TASK_BOARD_TOKEN=tb_xxx');
    setText('cmd-inject', cli + ' inject');
    setText(
      'cmd-verify',
      cli + ' list\n' + cli + ' add --title "' + t('install.exampleTask') + '" --source "' +
        t('install.exampleSource') + '" --accept "' + t('install.exampleAccept') + '"',
    );
    setText('cmd-alias', "alias tb='" + cli + "'");
    setText('cmd-usage', t('install.usageCommands'));
  }

  function refreshAll() {
    applyI18n();
    updateCommands();
    const injectToggle = document.getElementById('inject-agent-toggle');
    const injectWrap = document.getElementById('inject-command-wrap');
    if (injectToggle && injectWrap) injectWrap.hidden = !injectToggle.checked;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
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
      return ok;
    } catch (error) {
      return false;
    }
  }

  document.addEventListener('click', async function (event) {
    const button = event.target.closest('[data-copy-target]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('data-copy-target'));
    if (!target) return;
    const ok = await copyText(target.textContent);
    const original = button.textContent;
    button.textContent = ok ? t('install.copied') : t('install.copyFailed');
    setTimeout(function () { button.textContent = original; }, 1500);
  });

  document.querySelectorAll('[data-lang-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      state.lang = state.lang === 'en' ? 'zh' : 'en';
      storeLang(state.lang);
      renderIdeSelect();
      refreshAll();
    });
  });

  const selectEl = document.getElementById('skill-target-select');
  const pathInput = document.getElementById('skill-target-path');
  selectEl.addEventListener('change', function () {
    const preset = IDE_PRESETS.find(function (item) { return item.id === selectEl.value; });
    if (preset && preset.dir) {
      state.ide = { id: preset.id, path: preset.dir };
    } else if (preset) {
      state.ide = { id: 'custom', path: pathInput.value.trim() || '.codebuddy/skills' };
      pathInput.focus();
    }
    pathInput.value = state.ide.path;
    storeIde(state.ide.id, state.ide.path);
    refreshAll();
  });
  pathInput.addEventListener('input', function () {
    state.ide = { id: selectEl.value || 'custom', path: pathInput.value.trim() };
    storeIde(state.ide.id, pathInput.value);
    refreshAll();
  });

  const injectToggleEl = document.getElementById('inject-agent-toggle');
  if (injectToggleEl) {
    injectToggleEl.addEventListener('change', function () {
      const injectWrap = document.getElementById('inject-command-wrap');
      if (injectWrap) injectWrap.hidden = !injectToggleEl.checked;
    });
  }

  renderIdeSelect();
  refreshAll();

  fetch('/api/install-info')
    .then(function (response) { return response.json(); })
    .then(function (info) {
      state.infoLoaded = true;
      state.origin = info.origin || window.location.origin;
      state.version = info.version || '';
      state.skillZipAvailable = Boolean(info.skillZipAvailable);
      state.skillZipPath = info.skillZipPath || '/download/task-board-skill.zip';
      refreshAll();
    })
    .catch(function () {
      state.infoLoaded = true;
      state.skillZipAvailable = false;
      refreshAll();
    });
})();
