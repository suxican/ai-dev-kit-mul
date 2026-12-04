#!/usr/bin/env node
// ai-kit：把「多 AI 协作协议」装进项目、升级、管理任务 worktree、体检。
// 零依赖，Node >= 18，Windows / macOS / Linux 通用。

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KIT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = path.join(KIT_ROOT, 'template');
const KIT_VERSION = JSON.parse(fs.readFileSync(path.join(KIT_ROOT, 'package.json'), 'utf8')).version;
const CONFIG_FILE = '.ai-kit.json';
const BEGIN = '<!-- ai-kit:begin -->';
const END = '<!-- ai-kit:end -->';

// 文件分三类：
//  block   —— 只替换 BEGIN/END 之间的内容，其余部分归项目所有
//  managed —— 整个文件归 kit 所有，update 时覆盖
//  seed    —— 只在不存在时创建，之后归项目所有
const BLOCK_FILES = ['AGENTS.md', 'CLAUDE.md'];
const MANAGED_DIRS = ['docs/ai/playbooks'];

// ---------- 小工具 ----------
const c = {
  ok: (s) => `\x1b[32m${s}\x1b[0m`,
  warn: (s) => `\x1b[33m${s}\x1b[0m`,
  err: (s) => `\x1b[31m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
};
const log = (...a) => console.log(...a);
const die = (msg) => { console.error(c.err('✖ ' + msg)); process.exit(1); };

function parseArgs(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) opt[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) opt[k] = argv[++i];
      else opt[k] = true;
    } else pos.push(a);
  }
  return { pos, opt };
}

function walk(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join('/')];
  });
}

const read = (p) => fs.readFileSync(p, 'utf8');
function write(p, content) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', shell: false, maxBuffer: 512 * 1024 * 1024 });
  if (r.error) return { code: 1, out: '', err: `${cmd} 执行失败：${r.error.message}` };
  return { code: r.status ?? 1, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
}
const git = (args, cwd) => run('git', args, cwd);

function hasCommand(cmd) {
  const finder = process.platform === 'win32' ? 'where' : 'which';
  return run(finder, [cmd]).code === 0;
}

function extractBlock(text) {
  const s = text.indexOf(BEGIN), e = text.indexOf(END);
  if (s === -1 || e === -1 || e < s) return null;
  return text.slice(s, e + END.length);
}

// 把模板中的 kit 区块合并进项目文件
function mergeBlock(target, templateText, fileName) {
  const block = extractBlock(templateText);
  if (!fs.existsSync(target)) return { content: templateText, action: 'created' };
  const cur = read(target);
  const old = extractBlock(cur);
  if (old) {
    if (old === block) return { content: cur, action: 'unchanged' };
    return { content: cur.replace(old, block), action: 'updated' };
  }
  // 已有文件但没有 kit 区块：插入，保留原有内容
  if (fileName === 'CLAUDE.md') {
    const lines = cur.split(/\r?\n/);
    const hasImport = lines.some((l) => l.trim() === '@AGENTS.md');
    const rest = hasImport ? lines.filter((l) => l.trim() !== '@AGENTS.md').join('\n') : cur;
    return { content: `@AGENTS.md\n\n${block}\n\n${rest.trimStart()}`, action: 'merged' };
  }
  const m = cur.match(/^# .*\r?\n/);
  if (m) return { content: m[0] + '\n' + block + '\n\n' + cur.slice(m[0].length).trimStart(), action: 'merged' };
  return { content: block + '\n\n' + cur, action: 'merged' };
}

function loadConfig(dir) {
  const p = path.join(dir, CONFIG_FILE);
  return fs.existsSync(p) ? JSON.parse(read(p)) : null;
}
function saveConfig(dir, cfg) {
  write(path.join(dir, CONFIG_FILE), JSON.stringify(cfg, null, 2) + '\n');
}

function report(rel, action) {
  const tag = { created: c.ok('新建'), updated: c.ok('更新'), merged: c.warn('合并'), unchanged: c.dim('不变'), skipped: c.dim('保留') }[action] || action;
  log(`  ${tag}  ${rel}`);
}

// ---------- 安装 / 升级 ----------
function apply(dir, cfg, mode) {
  // 1. 区块文件
  const blockFiles = [...BLOCK_FILES];
  if (cfg.gemini) blockFiles.push('GEMINI.md');
  for (const f of blockFiles) {
    const src = f === 'GEMINI.md' ? path.join(TEMPLATE, 'optional', f) : path.join(TEMPLATE, f);
    const r = mergeBlock(path.join(dir, f), read(src), f);
    if (r.action !== 'unchanged') write(path.join(dir, f), r.content);
    report(f, r.action);
  }

  // 2. 其余模板文件
  const files = walk(TEMPLATE).filter((f) => !BLOCK_FILES.includes(f) && !f.startsWith('optional/'));
  const seeds = cfg.tasks === 'markdown' ? walk(path.join(TEMPLATE, 'tasks-markdown')) : [];
  for (const f of files) {
    if (f.startsWith('tasks-markdown/')) continue;
    const managed = MANAGED_DIRS.some((d) => f.startsWith(d + '/'));
    const dst = path.join(dir, f);
    const src = read(path.join(TEMPLATE, f));
    if (!fs.existsSync(dst)) { write(dst, src); report(f, 'created'); }
    else if (managed) {
      if (read(dst) === src) report(f, 'unchanged');
      else { write(dst, src); report(f, 'updated'); }
    } else if (mode === 'init') report(f, 'skipped');
  }
  for (const f of seeds) {
    const dst = path.join(dir, f);
    if (!fs.existsSync(dst)) { write(dst, read(path.join(TEMPLATE, 'tasks-markdown', f))); report(f, 'created'); }
  }
}

function cmdInit(pos, opt) {
  const dir = path.resolve(pos[0] || '.');
  fs.mkdirSync(dir, { recursive: true });
  if (loadConfig(dir) && !opt.force) die(`${dir} 已经安装过 ai-kit。升级请用：ai-kit update，重装请加 --force`);

  let tasks = opt.tasks || 'auto';
  if (tasks === 'auto') tasks = fs.existsSync(path.join(dir, 'backlog')) ? 'backlog' : 'markdown';
  if (!['backlog', 'markdown'].includes(tasks)) die('--tasks 只能是 backlog、markdown 或 auto');

  const cfg = { kitVersion: KIT_VERSION, tasks, gemini: !!opt.gemini, installedAt: new Date().toISOString() };
  log(`\n在 ${dir} 安装 ai-dev-kit v${KIT_VERSION}（任务记录：${tasks}）\n`);
  apply(dir, cfg, 'init');
  saveConfig(dir, cfg);
  report(CONFIG_FILE, 'created');

  if (git(['rev-parse', '--is-inside-work-tree'], dir).code !== 0) {
    const r = git(['init'], dir);
    log(r.code === 0 ? `  ${c.ok('git')}   已初始化仓库` : c.warn('  未能 git init：' + r.err));
  }

  log('\n接下来：');
  log('  1. 填写 AGENTS.md 下半部分「项目信息」（技术栈、常用命令最重要），可以让任一 AI 帮你填。');
  if (tasks === 'backlog') {
    log(hasCommand('backlog')
      ? '  2. 运行 backlog init 初始化任务看板（问到 AI 指令文件时选 MCP 或跳过，AGENTS.md 已经由 ai-kit 维护；推荐 backlog init --defaults --integration-mode none），然后把 backlog/config.yml 的 statuses 改成协议状态：["TODO", "READY", "IN_PROGRESS", "REVIEW", "CHANGES_REQUESTED", "BLOCKED", "DONE"]，default_status 设为 "TODO"（ai-kit doctor 会检查）。'
      : '  2. 安装 Backlog.md：npm i -g backlog.md，然后运行 backlog init。');
  } else {
    log('  2. 任务记录在 docs/ai/TASKS.md。以后想换成 Backlog.md：backlog init 后运行 ai-kit update --tasks backlog。');
  }
  log('  3. 提交：git add -A && git commit -m "chore: 安装 ai-dev-kit"');
  log('  4. 在任意 AI 工具里说：「读 AGENTS.md，按规划剧本帮我把 <需求> 拆成任务」。');
  log('  运行 ai-kit doctor 检查环境。\n');
}

function cmdUpdate(pos, opt) {
  const dir = path.resolve(pos[0] || '.');
  const cfg = loadConfig(dir);
  if (!cfg) die(`${dir} 还没有安装 ai-kit，请先运行 ai-kit init`);
  if (opt.tasks) cfg.tasks = opt.tasks;
  if (opt.gemini) cfg.gemini = true;
  log(`\n升级 ${dir}：v${cfg.kitVersion} → v${KIT_VERSION}\n`);
  apply(dir, cfg, 'update');
  cfg.kitVersion = KIT_VERSION;
  cfg.updatedAt = new Date().toISOString();
  saveConfig(dir, cfg);
  log('\n完成。用 git diff 查看改动后再提交。\n');
}

// ---------- 任务 worktree ----------
function repoRoot(dir) {
  const r = git(['rev-parse', '--show-toplevel'], dir);
  if (r.code !== 0) die('当前目录不是 git 仓库');
  return path.resolve(r.out);
}

// ---------- 任务编号 ----------
// 规则（task new 不写 ID 时用）：
// 1. 分别按各来源的规则提取“规范 ID”，再对 ID 去重（同一个任务出现在总表、详情文件、分支里只算一个；
//    不区分大小写，和下面的占用检查一致：Windows 上 task/t001 与 task/T001 是同一个引用）：
//    - docs/ai/TASKS.md 第一列；docs/ai/tasks/<ID>.md；
//    - Backlog.md 的 task-N.md / task-N - 标题.md（backlog/tasks、completed、archive/tasks）；
//    - task/<ID> 分支和标签（含已合并未删的）。只认文件，不认目录和别的扩展名；
//    - 除了工作目录，还要看新分支起点那个提交里的记录（--base 指向别的分支时，那边已登记的编号也不能重用）。
// 2. 取 ID 个数最多的前缀（并列时 T 优先），该前缀里最大数字 +1，位数与已有的一致；数字用 BigInt。
// 3. 候选编号被占用就继续往后找：已有同名分支，或者引用路径冲突（已有 task/T001/spike 时不能再建 task/T001，
//    反过来也一样），都按不分大小写比较。
// 读取任何来源失败（不是“不存在”）就停下报错，不能静默跳过，否则会重用已登记的编号。
// 已删除且没有任何记录的编号无从得知，所以任务记录不要删，状态用 DONE/BLOCKED 表示。
const TASK_ID_RE = /^([A-Za-z_.-]*?)(\d+)$/; // 前缀 + 数字，整个字符串都要匹配

function idFromMarkdownName(name) {
  const m = name.match(/^(.+)\.md$/);
  return m && TASK_ID_RE.test(m[1]) ? m[1] : null;
}
// Backlog.md 的任务前缀可以自定义（backlog init --task-prefix，只能是字母），文件名是 <前缀>-<数字>[ - 标题].md
function idFromBacklogName(name) {
  const m = name.match(/^([A-Za-z]+-\d+)(?: - .*)?\.md$/);
  return m ? m[1] : null;
}
// 读 backlog/config.yml 里的任务前缀和补零位数（读不到就按 Backlog.md 的默认值）
function backlogSettings(root) {
  let text = '';
  try { text = fs.readFileSync(path.join(root, 'backlog', 'config.yml'), 'utf8'); } catch { /* 还没 backlog init */ }
  const val = (k) => (text.match(new RegExp(`^${k}:\\s*["']?([^"'\\s#]+)`, 'm')) || [])[1];
  const prefix = /^[A-Za-z]+$/.test(val('task_prefix') || '') ? val('task_prefix').toLowerCase() : 'task';
  const pad = Number(val('zero_padded_ids'));
  return { prefix, width: Number.isInteger(pad) && pad > 0 ? pad : 1 };
}
const TASK_DIRS = [
  ['docs/ai/tasks', idFromMarkdownName],
  ['backlog/tasks', idFromBacklogName],
  ['backlog/completed', idFromBacklogName],
  ['backlog/archive/tasks', idFromBacklogName],
];

// 读 git 输出，失败就停下：区分“记录不存在”（调用方先判断）和“读取失败”
function mustGit(args, root, what) {
  const r = git(args, root);
  if (r.code !== 0) die(`自动编号时读取${what}失败，为避免重用已登记的编号，已停止：\n${r.err}`);
  return r.out;
}

function collectTaskIds(root, startSha) {
  const ids = new Map(); // 小写 → 规范 ID（有大写字母的写法优先）
  const add = (id) => {
    const key = id.toLowerCase();
    if (!ids.has(key) || (id !== key && ids.get(key) === key)) ids.set(key, id);
  };
  const addTable = (text) => {
    for (const l of text.split(/\r?\n/)) {
      const m = l.match(/^\|\s*([\w.-]+)\s*\|/);
      if (m && TASK_ID_RE.test(m[1])) add(m[1]);
    }
  };
  const addNames = (names, fn) => {
    for (const n of names) {
      const id = fn(n);
      if (id) add(id);
    }
  };
  const stat = (p) => {
    try { return fs.statSync(p); } catch (e) {
      if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null;
      die(`自动编号时读取 ${p} 失败，已停止：${e.message}`);
    }
  };
  // 工作目录：只认真正的文件 / 目录，同名的普通文件不当目录扫
  const table = path.join(root, 'docs/ai/TASKS.md');
  if (stat(table)?.isFile()) addTable(read(table));
  for (const [d, fn] of TASK_DIRS) {
    const abs = path.join(root, d);
    if (!stat(abs)?.isDirectory()) continue;
    try {
      addNames(fs.readdirSync(abs, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name), fn);
    } catch (e) { die(`自动编号时读取 ${abs} 失败，已停止：${e.message}`); }
  }
  // 新分支的起点提交
  if (startSha) {
    const listed = mustGit(['ls-tree', startSha, '--', 'docs/ai/TASKS.md'], root, '起点提交里的任务总表');
    if (listed) addTable(mustGit(['show', `${startSha}:docs/ai/TASKS.md`], root, '起点提交里的任务总表'));
    for (const [d, fn] of TASK_DIRS) {
      const out = mustGit(['-c', 'core.quotepath=false', 'ls-tree', startSha, `${d}/`], root, `起点提交里的 ${d}`);
      const files = out.split('\n').map((l) => l.match(/^\d+ blob \w+\t(.+)$/)).filter(Boolean).map((m) => path.posix.basename(m[1]));
      addNames(files, fn);
    }
  }
  // 分支和标签：用完整引用名，避免 task/T001 同时是分支和标签时被缩写成 heads/task/T001
  for (const kind of ['heads', 'tags']) {
    const base = `refs/${kind}/task/`;
    for (const ref of mustGit(['for-each-ref', '--format=%(refname)', base], root, '任务分支和标签').split('\n')) {
      const id = ref.startsWith(base) ? ref.slice(base.length) : '';
      if (TASK_ID_RE.test(id)) add(id);
    }
  }
  return [...ids.values()];
}

function nextTaskId(root, startSha) {
  const backlog = loadConfig(root)?.tasks === 'backlog';
  const ids = collectTaskIds(root, startSha);
  const groups = new Map(); // 前缀（小写）→ { prefix, n: ID 个数, max: BigInt, width }
  for (const id of ids) {
    const [, prefix, digits] = id.match(TASK_ID_RE);
    const key = prefix.toLowerCase();
    const g = groups.get(key) || { prefix, n: 0, max: 0n, width: 0 };
    if (key === 't') g.prefix = 'T'; // T / t 视为同一个前缀，统一用大写
    else if (prefix !== key && g.prefix === key) g.prefix = prefix; // 有大写字母的写法优先
    g.n++;
    if (BigInt(digits) > g.max) g.max = BigInt(digits);
    g.width = Math.max(g.width, digits.length);
    groups.set(key, g);
  }
  // Backlog 模式：前缀和补零位数以 backlog/config.yml 为准（历史里的 T001、旧补零位数不能带偏编号，
  // 否则和 Backlog 自己的下一张卡对不上）；数字取该前缀已有的最大值 +1。Markdown 模式按记录个数投票。
  const best = backlog
    ? (({ prefix, width }) => ({ prefix: prefix + '-', width, max: groups.get(prefix + '-')?.max ?? 0n }))(backlogSettings(root))
    : [...groups.values()].sort((a, b) => b.n - a.n || (a.prefix === 'T' ? -1 : b.prefix === 'T' ? 1 : a.prefix.localeCompare(b.prefix)))[0]
      || { prefix: 'T', max: 0n, width: 3 };
  // 占用检查用本地所有分支（小写）：同名，或引用路径冲突（task/T001 与 task/T001/spike 不能同时存在）
  const heads = mustGit(['for-each-ref', '--format=%(refname)', 'refs/heads/'], root, '本地分支').split('\n')
    .filter(Boolean).map((r) => r.slice('refs/heads/'.length).toLowerCase());
  if (heads.includes('task')) die('已有一个名为 task 的分支，它会让所有 task/<ID> 分支都无法创建。请先重命名或删除它（git branch -m task <新名字>）。');
  const taken = new Set(ids.map((s) => s.toLowerCase()));
  const clash = (cand) => {
    const b = `task/${cand}`.toLowerCase();
    return taken.has(cand.toLowerCase()) || heads.some((h) => h === b || h.startsWith(`${b}/`) || b.startsWith(`${h}/`));
  };
  let n = best.max + 1n;
  for (;;) {
    const cand = best.prefix + String(n).padStart(best.width, '0');
    if (!clash(cand)) return cand;
    n += 1n;
  }
}

function cmdTask(pos, opt) {
  const noWorktree = opt['no-worktree'] !== undefined;
  // `task new --no-worktree T004` 时，parseArgs 会把 T004 当成选项的值，这里还原
  if (typeof opt['no-worktree'] === 'string' && pos.length < 2) pos.push(opt['no-worktree']);
  const [sub] = pos;
  let id = pos[1];
  for (const k of ['dir', 'base']) {
    if (opt[k] !== undefined && (typeof opt[k] !== 'string' || !opt[k])) die(`--${k} 需要一个值，例如 --${k}=<值>`);
  }
  if (noWorktree && sub !== 'new') die('--no-worktree 只用于 task new');
  if (noWorktree && opt.dir !== undefined) die('--no-worktree 不创建目录，不能同时用 --dir');
  const root = repoRoot(process.cwd());
  const name = path.basename(root);

  if (sub === 'list' || !sub) {
    log(git(['worktree', 'list'], root).out);
    return;
  }
  // 新分支的实际起点：--base，否则是当前所在分支（游离 HEAD 时是 HEAD）。已有分支的起点未知。
  // 基准固定成提交号：HEAD、HEAD~1 这类相对引用在任务 worktree 里会重新解析，审核范围就错了。
  // 短名同时是本地分支和标签时（如标签 main + 分支 main），git 默认解析成标签，会从错误的提交切出，
  // 还会漏掉分支上已登记的编号。所以只对“分支短名”套用分支优先：存在同名本地分支就用 refs/heads/<名字>。
  // 用户明确写的完整引用（refs/…、heads/…、tags/…）、完整提交号（40/64 位十六进制，git 自己也是对象 ID 优先）、
  // HEAD、HEAD~1 这类表达式都原样解析，不能被一个碰巧同名的本地分支覆盖。
  const resolveRef = (ref) => {
    const explicit = ref === 'HEAD' || /^(refs|heads|tags|remotes)\//.test(ref) || /^([0-9a-f]{40}|[0-9a-f]{64})$/i.test(ref);
    const isBranch = !explicit && git(['show-ref', '--verify', '--quiet', `refs/heads/${ref}`], root).code === 0;
    return git(['rev-parse', '--verify', `${isBranch ? `refs/heads/${ref}` : ref}^{commit}`], root);
  };
  const startRef = opt.base || git(['branch', '--show-current'], root).out || 'HEAD'; // 只用于显示
  const startSpec = opt.base || 'HEAD'; // 真正解析的引用：默认直接用 HEAD，同名标签不会替换当前分支
  let startSha = null;
  // task new 不写 ID 时自动编号。要先解析起点：起点提交里已登记的编号也不能重用
  const auto = !id && sub === 'new';
  if (auto) {
    if (git(['rev-parse', '--verify', 'HEAD'], root).code !== 0) die('仓库还没有任何提交，请先提交一次');
    startSha = resolveRef(startSpec);
    if (startSha.code !== 0) die(`无法解析基准 ${startRef}：${startSha.err}`);
    id = nextTaskId(root, startSha.out);
  }
  if (!id) die(`用法：ai-kit task ${sub} <任务ID>`);
  if (!/^[\w.-]+$/.test(id)) die('任务 ID 只能包含字母、数字、. _ -');
  const wt = path.resolve(opt.dir || path.join(root, '..', `${name}-${id}`));
  const branch = `task/${id}`;

  if (sub === 'new') {
    if (git(['rev-parse', '--verify', 'HEAD'], root).code !== 0) die('仓库还没有任何提交，请先提交一次');
    if (!noWorktree && fs.existsSync(wt)) die(`${wt} 已存在`);
    // 用完整引用名判断分支是否存在：同名标签（task/T001 既是标签又是分支）不能让 rev-parse 缩写出错
    const exists = git(['show-ref', '--verify', '--quiet', `refs/heads/${branch}`], root).code === 0;
    // 自动编号绝不能落到“切进已有分支”的路径上，否则会把已有任务报成新分配的
    if (auto && exists) die(`自动分配的 ID ${id} 已被分支 ${branch} 占用，请手动指定 ID`);
    if (!exists && !startSha) startSha = resolveRef(startSpec);
    if (startSha && startSha.code !== 0) die(`无法解析基准 ${startRef}：${startSha.err}`);
    const dirty = noWorktree ? git(['status', '--porcelain', '--untracked-files=no'], root).out : '';
    if (dirty) die('工作区有未提交的修改，切换分支会把它们带进任务分支。请先提交或暂存，再重试。');
    const here = noWorktree ? git(['branch', '--show-current'], root).out : '';
    // 新分支先用 git update-ref 按提交号建好，再检出：git switch -c / worktree add -b / branch 的起点会先按引用名解析，
    // 碰巧有本地分支叫这个提交号时会被它覆盖；update-ref 的新值只按对象 ID 解析。
    if (!exists) {
      const mk = git(['update-ref', '-m', 'ai-kit task new', `refs/heads/${branch}`, startSha.out, ''], root); // 末尾的空串表示该分支此前必须不存在
      if (mk.code !== 0) die(mk.err);
    }
    const args = noWorktree
      ? ['switch', '--no-overwrite-ignore', branch]
      : ['worktree', 'add', wt, branch];
    const r = here === branch ? { code: 0 } : git(args, root);
    if (r.code !== 0) {
      if (!noWorktree) {
        // git 返回非零不等于 worktree 没建成（post-checkout 钩子失败时 worktree 已登记并检出了这个分支）。
        // 分支已被某个 worktree 检出就绝不能删，否则 worktree 会停在已删除的分支上；没被检出才撤掉刚建的分支，并按旧值删除。
        // 找出占用这个分支的 worktree 的注册目录，和本次请求的目录比较：一致才说明是本次建成的
        const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
        let holder = null, cur = null;
        for (const l of git(['worktree', 'list', '--porcelain'], root).out.split(/\r?\n/)) {
          if (l.startsWith('worktree ')) cur = l.slice(9).trim();
          else if (l.trim() === `branch refs/heads/${branch}`) holder = cur;
        }
        if (holder && norm(holder) !== norm(wt)) die(`分支 ${branch} 已被另一个 worktree 检出：${holder}。本次请求的目录 ${wt} 没有创建。\n${r.err}`); // 保留已检出的分支
        if (holder) die(`git 返回了错误，但 worktree 已建成并检出了 ${branch}（常见原因是 post-checkout 钩子失败）。目录：${wt}。请到该目录运行 git status 检查，任务可以继续；不想要时用 ai-kit task remove 移除。\n${r.err}`);
        if (!exists) git(['update-ref', '-d', `refs/heads/${branch}`, startSha.out], root); // 刚建的分支，worktree 没建成就撤掉，免得留下半成品
        die(r.err);
      }
      // git 返回非零不等于没动：post-checkout 钩子失败时分支已切过去；更新 HEAD 失败时分支没变，但文件和暂存区可能已经改了。
      // 所以只报告能核实的分支状态和 git 的原始错误，不对工作区做任何“没改动”的保证，让用户自己看 git status。
      const now = git(['branch', '--show-current'], root).out;
      if (now === branch) die(`git 返回了错误，但已经切换到 ${branch}（文件也已更新）。常见原因是 post-checkout 钩子失败。请运行 git status 检查当前状态：\n${r.err}`);
      if (!exists) git(['update-ref', '-d', `refs/heads/${branch}`], root); // 没切过去，就撤掉刚建的分支，保持和 git switch -c 一样不留半成品
      die(`切换到 ${branch} 失败，当前分支仍是 ${now || '游离 HEAD'}。工作区和暂存区是否已被部分改动无法确认（被 git 忽略的本地文件与目标分支冲突时 git 会拒绝覆盖；更新 HEAD 失败时文件可能已经变了），请先运行 git status 检查：\n${r.err}`);
    }
    if (noWorktree) {
      log(c.ok(`✔ 任务 ${id} 已切换到分支 ${branch}`) + c.dim(here === branch ? '（本来就在这个分支）' : ''));
      log(`  目录：${root}（没有创建 worktree）`);
    } else {
      log(c.ok(`✔ 任务 ${id} 的工作区已就绪`));
      log(`  目录：${wt}`);
    }
    log(c.ok(`  任务 ID：${id}`) + c.dim(auto ? '（自动分配）' : ''));
    log(`  分支：${branch}${exists ? '（已存在，直接检出）' : ''}`);
    const where = noWorktree ? root : wt;
    log('\n用要分配的 AI 工具打开这个目录，然后说：');
    log(`  执行：「读 AGENTS.md，按执行剧本做任务 ${id}（目录 ${where}，分支 ${branch}）」`);
    log(exists
      ? `  审核：「读 AGENTS.md，按审核剧本审核任务 ${id}（目录 ${where}，分支 ${branch}，基准以任务记录为准）」`
      : `  审核：「读 AGENTS.md，按审核剧本审核任务 ${id}（目录 ${where}，分支 ${branch}，基准 ${startSha.out.slice(0, 12)}，即创建时的 ${startRef}）」`);
    if (exists) log(c.dim('  该分支已存在，创建它时的起点无法确定：请在任务记录里写明基准，或让审核者向你确认。'));
    if (auto && loadConfig(root)?.tasks === 'markdown')
      log(c.dim(`提示：${id} 是新编号，还没有任务记录。请在 docs/ai/TASKS.md 登记，并新建 docs/ai/tasks/${id}.md（模板 T000-template.md）。`));
    if (noWorktree) log(c.dim(`提示：这个目录现在停在 ${branch}，同一时间只能做这一个任务；做完提交后用 git switch 切回主分支。`));
    else log(c.dim('提示：worktree 之间不会同步未提交的文件，任务记录和 HANDOFF 也要提交后才能被其他工作区看到。'));
  } else if (sub === 'remove') {
    if (!fs.existsSync(wt)) die(`没有找到 ${wt}。如果任务是用 --no-worktree 建的，没有目录可移除；合并后用 git branch -d ${branch} 删除分支即可`);
    const r = git(['worktree', 'remove', wt], root);
    if (r.code !== 0) die(r.err + '\n（有未提交修改时 git 会拒绝删除，请先处理）');
    log(c.ok(`✔ 已移除 ${wt}`) + c.dim(`（分支 ${branch} 保留，合并后可用 git branch -d ${branch} 删除）`));
  } else die(`未知子命令：task ${sub}`);
}

// ---------- 任务流程检查（只警告，不算错误） ----------
// 来自真实试用：任务直接做在主分支、一个提交混了多个任务、DONE 的分支没合并，都会让审核和回滚变难。
function checkTaskFlow(dir, cfg, warn) {
  const branches = git(['for-each-ref', '--format=%(refname:short)', 'refs/heads'], dir).out.split('\n').filter(Boolean);
  const base = ['main', 'master'].find((b) => branches.includes(b));
  const current = git(['branch', '--show-current'], dir).out;

  // 1. 任务分支领先主分支、尚未合并
  if (base) {
    for (const b of branches.filter((x) => x.startsWith('task/'))) {
      const n = Number(git(['rev-list', '--count', `${base}..${b}`], dir).out);
      if (n > 0) warn(`${b} 比 ${base} 多 ${n} 个提交，尚未合并（合并需用户确认；合并前其他分支看不到它的任务状态和 HANDOFF）`);
    }
    const inWorktree = new Set([...git(['worktree', 'list', '--porcelain'], dir).out.matchAll(/^branch refs\/heads\/(.+)$/gm)].map((m) => m[1].trim()));
    // 已合并的任务分支只是残留，提示清理（不自动删；删除分支需用户授权）
    const merged = git(['branch', '--merged', base, '--format=%(refname:short)'], dir).out.split('\n')
      .filter((x) => x.startsWith('task/') && x !== current && !inWorktree.has(x));
    // 分支名不拼进可复制的命令（名字里可能有 shell 特殊字符），只列名字并给固定用法
    if (merged.length) warn(`${merged.length} 个任务分支已合并进 ${base}：${merged.join('、')}。用户同意后可逐个用 git branch -d <分支名> 清理（分支名含特殊字符时请加引号）`);
  }

  // 2. 单个提交混了多个任务 ID
  const subjects = git(['log', '-20', '--format=%h %s'], dir).out.split('\n').filter(Boolean);
  // 已登记的任务 ID（总表和 task 分支）：纯字母的合法 ID 也要认
  const known = new Set(branches.filter((x) => x.startsWith('task/')).map((x) => x.slice(5)));
  const taskTable = path.join(dir, 'docs/ai/TASKS.md');
  if (fs.existsSync(taskTable)) {
    for (const l of read(taskTable).split('\n')) {
      const m = l.match(/^\|\s*([\w.-]+)\s*\|[^|]*\|\s*(TODO|READY|IN_PROGRESS|REVIEW|DONE|BLOCKED|CHANGES_REQUESTED)\s*\|/);
      if (m) known.add(m[1]);
    }
  }
  for (const line of subjects) {
    // scope 里可以列多个 ID：feat(T001,T002): …；ID 沿用 task 命令的字符规则，且含数字或是已登记的任务（排除 handoff、api 这类普通 scope）
    const ids = new Set([...line.matchAll(/\w+\(([^)]*)\)!?:/g)]
      .flatMap((m) => m[1].split(/[,\s/+&、]+/)).filter((t) => known.has(t) || /^[\w.-]*\d[\w.-]*$/.test(t)));
    if (ids.size > 1) warn(`提交 ${line.slice(0, 7)} 同时涉及 ${[...ids].join('、')}，一个提交只应对应一个任务`);
  }

  // 3. 任务在做或待审，但没有 task/<ID> 分支，且当前就在主分支
  const tasksFile = path.join(dir, 'docs/ai/TASKS.md');
  if (cfg?.tasks === 'markdown' && fs.existsSync(tasksFile) && base && current === base) {
    for (const line of read(tasksFile).split('\n')) {
      const m = line.match(/^\|\s*([\w.-]+)\s*\|[^|]*\|\s*(IN_PROGRESS|REVIEW)\s*\|/);
      if (m && !branches.includes(`task/${m[1]}`))
        warn(`任务 ${m[1]} 为 ${m[2]}，但没有 task/${m[1]} 分支：改动可能直接做在 ${base} 上，请在任务记录写明提交号，审核按提交审`);
    }
  }
}

// ---------- 体检 ----------
function cmdDoctor(pos) {
  const dir = path.resolve(pos[0] || '.');
  let problems = 0;
  const ok = (m) => log('  ' + c.ok('✔') + ' ' + m);
  const bad = (m) => { problems++; log('  ' + c.err('✖') + ' ' + m); };
  const warn = (m) => log('  ' + c.warn('!') + ' ' + m);

  log(`\nai-dev-kit v${KIT_VERSION} 体检：${dir}\n\n项目文件`);
  const cfg = loadConfig(dir);
  if (!cfg) bad('未安装 ai-kit（运行 ai-kit init）');
  else if (cfg.kitVersion !== KIT_VERSION) warn(`项目使用 v${cfg.kitVersion}，当前 kit 为 v${KIT_VERSION}，可运行 ai-kit update`);
  else ok(`已安装 v${cfg.kitVersion}，任务记录：${cfg.tasks}`);

  const agents = path.join(dir, 'AGENTS.md');
  if (!fs.existsSync(agents)) bad('缺少 AGENTS.md');
  else {
    const t = read(agents);
    extractBlock(t) ? ok('AGENTS.md 含协作协议') : bad('AGENTS.md 缺少 ai-kit 区块');
    const tableRows = t.split('\n').filter((l) => /^\| (安装依赖|本地运行|测试|构建) \| *\|$/.test(l.trim()));
    if (tableRows.length) warn(`AGENTS.md「常用命令」还有 ${tableRows.length} 项没填`);
  }
  const claude = path.join(dir, 'CLAUDE.md');
  if (!fs.existsSync(claude)) bad('缺少 CLAUDE.md（Claude Code 有 CLAUDE.md 时不会读 AGENTS.md）');
  else read(claude).split(/\r?\n/).some((l) => l.trim() === '@AGENTS.md') ? ok('CLAUDE.md 导入了 AGENTS.md') : bad('CLAUDE.md 没有 @AGENTS.md 导入行');
  if (fs.existsSync(path.join(dir, 'GEMINI.md')) && !extractBlock(read(path.join(dir, 'GEMINI.md'))))
    warn('存在 GEMINI.md 但没有转发到 AGENTS.md：Antigravity 会优先读 GEMINI.md');
  for (const f of ['docs/ai/HANDOFF.md', 'docs/ai/playbooks/plan.md', 'docs/ai/playbooks/execute.md', 'docs/ai/playbooks/review.md', 'docs/ai/playbooks/handoff.md'])
    fs.existsSync(path.join(dir, f)) ? ok(f) : bad(`缺少 ${f}`);
  if (cfg?.tasks === 'backlog' && !fs.existsSync(path.join(dir, 'backlog')))
    bad(fs.existsSync(path.join(dir, '.backlog'))
      ? '配置为 backlog，只找到 .backlog/ 目录。ai-kit 目前只认默认的 backlog/ 目录，请改用默认布局（backlog init 时不要改 --backlog-dir）'
      : '配置为 backlog 但没有 backlog/ 目录（运行 backlog init）');
  if (cfg?.tasks === 'backlog') {
    // 协作协议的状态是 TODO/READY/IN_PROGRESS/REVIEW/CHANGES_REQUESTED/BLOCKED/DONE，Backlog.md 默认只有 To Do/In Progress/Done，
    // 不改 backlog/config.yml 的 statuses，AI 就没法把任务设成 READY / REVIEW（backlog task edit -s READY 会被拒绝）
    // 本版本只认默认布局：backlog/config.yml。.backlog、自定义目录、--config-location root（backlog.config.yml）都不识别。
    if (fs.existsSync(path.join(dir, 'backlog'))) {
      const need = ['TODO', 'READY', 'IN_PROGRESS', 'REVIEW', 'CHANGES_REQUESTED', 'BLOCKED', 'DONE'];
      const fix = '请改成 statuses: ["TODO", "READY", "IN_PROGRESS", "REVIEW", "CHANGES_REQUESTED", "BLOCKED", "DONE"]，并把 default_status 设为 "TODO"';
      let cfgText = null;
      try { cfgText = fs.readFileSync(path.join(dir, 'backlog', 'config.yml'), 'utf8'); } catch { /* 下面统一提示 */ }
      const unq = (s) => s.trim().replace(/^["']|["']$/g, '').toUpperCase();
      let have = null;
      if (cfgText !== null) {
        const lines = cfgText.split(/\r?\n/);
        const i = lines.findIndex((l) => /^statuses:/.test(l));
        if (i >= 0) {
          const rest = lines[i].replace(/^statuses:\s*/, '').replace(/^#.*$|\s+#.*$/, ''); // 键后的行尾注释（statuses: # 说明）不影响读取
          if (rest.startsWith('[') && rest.endsWith(']')) have = rest.slice(1, -1).split(',').map(unq).filter(Boolean); // 单行：[a, b]
          else if (rest === '') { // 多行：每行 - 状态
            have = [];
            for (const l of lines.slice(i + 1)) { const m = l.match(/^\s*-\s+(.+?)\s*(?:#.*)?$/); if (m) have.push(unq(m[1])); else if (l.trim() && !/^\s*#/.test(l)) break; }
          }
        }
      }
      if (cfgText === null) warn(fs.existsSync(path.join(dir, 'backlog.config.yml'))
        ? 'backlog/ 目录存在，但配置在根目录的 backlog.config.yml（--config-location root）。ai-kit 目前只认 backlog/config.yml，无法检查状态配置，也不会按这份配置自动编号；请改用默认布局（backlog init 时不要改 --config-location）'
        : 'backlog/ 目录存在，但没有 backlog/config.yml，无法检查状态配置（还没运行 backlog init，或配置放在了别处）。ai-kit 目前只认默认布局：backlog/ 目录 + backlog/config.yml');
      else if (!have || !have.length) warn('读不出 backlog/config.yml 的 statuses，无法检查状态配置。' + fix);
      else {
        const miss = need.filter((s) => !have.includes(s));
        if (miss.length) warn('backlog/config.yml 的 statuses 缺少协议状态：' + miss.join('、') + '。' + fix);
      }
      if (cfgText !== null) {
        const d = cfgText.match(/^default_status:\s*["']?([^"'\r\n#]*?)["']?\s*(?:#.*)?$/m);
        if (!d || d[1].trim().toUpperCase() !== 'TODO') warn(`backlog/config.yml 的 default_status 是 ${d ? `"${d[1].trim()}"` : '未设置'}，新建的任务卡不会是 TODO。请设为 "TODO"`);
      }
    }
  }

  log('\nGit');
  const inRepo = git(['rev-parse', '--is-inside-work-tree'], dir).code === 0;
  if (!inRepo) bad('不是 git 仓库');
  else {
    ok('git 仓库');
    const st = git(['status', '--porcelain'], dir).out;
    st ? warn(`有 ${st.split('\n').length} 个未提交的改动`) : ok('工作区干净');
    const wts = git(['worktree', 'list'], dir).out.split('\n').length;
    if (wts > 1) ok(`${wts - 1} 个任务 worktree（ai-kit task list 查看）`);
    checkTaskFlow(dir, cfg, warn);
  }

  log('\n已安装的工具（没装的不影响使用，按需安装）');
  const tools = [
    ['git', '版本管理（必需）'], ['node', 'ai-kit 运行环境（必需）'],
    ['claude', 'Claude Code'], ['codex', 'Codex CLI'], ['agy', 'Antigravity CLI'],
    ['cursor-agent', 'Cursor CLI'], ['gemini', 'Gemini CLI'],
    ['backlog', 'Backlog.md 任务看板'], ['rulesync', 'rulesync 规则同步'], ['specify', 'GitHub Spec Kit'],
  ];
  for (const [cmd, desc] of tools) {
    if (hasCommand(cmd)) ok(`${cmd.padEnd(13)} ${desc}`);
    else if (cmd === 'git' || cmd === 'node') bad(`${cmd.padEnd(13)} ${desc}`);
    else log('  ' + c.dim(`- ${cmd.padEnd(13)} ${desc}`));
  }

  log(problems ? c.err(`\n发现 ${problems} 个问题。\n`) : c.ok('\n一切正常。\n'));
  process.exitCode = problems ? 1 : 0;
}

function help() {
  log(`ai-kit v${KIT_VERSION} —— 多 AI 工具协同开发框架

用法：
  ai-kit init [目录] [--tasks auto|markdown|backlog] [--gemini] [--force]
        把协作协议装进项目（默认当前目录；目录不存在会新建并 git init）
  ai-kit update [目录] [--tasks markdown|backlog] [--gemini]
        升级到当前 kit 版本：只替换 kit 管理的区块和剧本，不动项目自己的内容
  ai-kit task new [ID] [--base 分支] [--dir 路径] [--no-worktree]
        为任务创建独立 worktree（默认 ../<项目名>-<ID>，分支 task/<ID>）。不写 ID 则自动编号（同一前缀最大数字 +1，创建成功后告诉你分配的 ID）
        --no-worktree：不建目录，只建分支并在当前目录切过去（任务串行、项目文件很大时用；工作区要干净）
  ai-kit task list | ai-kit task remove <ID>
  ai-kit doctor [目录]
        检查项目文件、Git 状态和已安装的 AI 工具
`);
}

const [cmd, ...rest] = process.argv.slice(2);
const { pos, opt } = parseArgs(rest);
switch (cmd) {
  case 'init': cmdInit(pos, opt); break;
  case 'update': cmdUpdate(pos, opt); break;
  case 'task': cmdTask(pos, opt); break;
  case 'doctor': cmdDoctor(pos); break;
  case '-v': case '--version': log(KIT_VERSION); break;
  case undefined: case 'help': case '-h': case '--help': help(); break;
  default:
    console.error(c.err(`✖ 未知命令：${cmd}`));
    help();
    process.exit(2);
}
