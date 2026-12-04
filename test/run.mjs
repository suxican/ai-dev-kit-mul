// 端到端测试：在临时目录里跑 init / update / task / doctor。运行：npm test
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'ai-kit.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-kit-test-'));
const kit = (args, cwd = tmp) => spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' });
const git = (args, cwd) => spawnSync('git', args, { cwd, encoding: 'utf8' });
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const exists = (...p) => fs.existsSync(path.join(...p));
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ✔ ' + name); };

console.log('ai-kit 测试，临时目录：' + tmp);

test('命令行入口：无参数和 --help 退出 0，未知命令退出非零', () => {
  assert.equal(kit([]).status, 0);
  assert.equal(kit(['--help']).status, 0);
  assert.equal(kit(['--version']).status, 0);
  const r = kit(['nosuchcmd']);
  assert.equal(r.status, 2, '未知命令不能当成功退出（脚本和 AI 会误以为命令执行了）');
  assert.ok(r.stderr.includes('未知命令：nosuchcmd'), r.stderr);
});

test('init 新项目：生成全部文件并 git init', () => {
  const r = kit(['init', 'app']);
  assert.equal(r.status, 0, r.stderr);
  const d = path.join(tmp, 'app');
  for (const f of ['AGENTS.md', 'CLAUDE.md', '.ai-kit.json', 'docs/ai/HANDOFF.md', 'docs/ai/TASKS.md',
    'docs/ai/tasks/T000-template.md', 'docs/ai/playbooks/plan.md', 'docs/ai/decisions/0000-template.md'])
    assert.ok(exists(d, f), '缺少 ' + f);
  assert.ok(!exists(d, 'GEMINI.md'), '默认不应生成 GEMINI.md');
  assert.ok(!exists(d, 'tasks-markdown'), '不应复制 tasks-markdown 目录本身');
  assert.ok(exists(d, '.git'));
  assert.equal(read(d, 'CLAUDE.md').split('\n')[0], '@AGENTS.md');
});

test('重复 init 被拒绝', () => {
  assert.notEqual(kit(['init', 'app']).status, 0);
});

test('update 只替换 kit 区块和剧本，保留项目内容', () => {
  const d = path.join(tmp, 'app');
  const agents = path.join(d, 'AGENTS.md');
  let t = read(agents);
  t = t.replace('不重复做全项目分析', '旧版本文字').replace('<!-- 一两句话：这个项目是什么、给谁用、当前阶段 -->', '我的项目说明');
  fs.writeFileSync(agents, t);
  fs.writeFileSync(path.join(d, 'docs/ai/playbooks/plan.md'), '被改坏的剧本');
  fs.writeFileSync(path.join(d, 'docs/ai/HANDOFF.md'), '我的交接内容');
  const r = kit(['update', 'app']);
  assert.equal(r.status, 0, r.stderr);
  const after = read(agents);
  assert.ok(after.includes('不重复做全项目分析'), 'kit 区块应被恢复');
  assert.ok(!after.includes('旧版本文字'));
  assert.ok(after.includes('我的项目说明'), '项目内容应保留');
  assert.ok(read(d, 'docs/ai/playbooks/plan.md').startsWith('# 剧本：规划'), '剧本应被覆盖');
  { // 规划剧本要有“一句话创建任务”这一节，且命令和关键步骤都在这一节里（不能只是别处提到命令）
    const plan = read(d, 'docs/ai/playbooks/plan.md');
    const s = plan.indexOf('## 用户只用一句话要求');
    assert.ok(s >= 0, '缺少“一句话创建任务”小节');
    const rest = plan.slice(s + 3);
    const next = rest.search(/\r?\n## /);
    const sec = next >= 0 ? rest.slice(0, next) : rest;
    for (const k of ['ai-kit task new', '进入输出里的任务目录', 'git stash', 'Backlog.md', 'ai-kit task new <这个ID>', '明确告诉用户'])
      assert.ok(sec.includes(k), `该小节应包含：${k}`);
  }
  assert.equal(read(d, 'docs/ai/HANDOFF.md'), '我的交接内容', 'HANDOFF 属于项目，不应覆盖');
});

test('init 已有 AGENTS.md / CLAUDE.md 的项目：合并而不是覆盖', () => {
  const d = path.join(tmp, 'legacy');
  fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 'AGENTS.md'), '# 老项目\n\n原有规则 A\n');
  fs.writeFileSync(path.join(d, 'CLAUDE.md'), '原有 Claude 规则 B\n');
  fs.mkdirSync(path.join(d, 'backlog'));
  const r = kit(['init', 'legacy', '--gemini']);
  assert.equal(r.status, 0, r.stderr);
  const a = read(d, 'AGENTS.md');
  assert.ok(a.startsWith('# 老项目\n'));
  assert.ok(a.includes('<!-- ai-kit:begin -->') && a.includes('原有规则 A'));
  const cl = read(d, 'CLAUDE.md');
  assert.ok(cl.startsWith('@AGENTS.md\n') && cl.includes('原有 Claude 规则 B'));
  assert.ok(exists(d, 'GEMINI.md'));
  assert.equal(JSON.parse(read(d, '.ai-kit.json')).tasks, 'backlog', '有 backlog/ 时应自动选择 backlog');
  assert.ok(!exists(d, 'docs/ai/TASKS.md'), 'backlog 模式不应生成 TASKS.md');
  // 再 update 一次应保持幂等
  const before = read(d, 'AGENTS.md');
  kit(['update', 'legacy']);
  assert.equal(read(d, 'AGENTS.md'), before);
});

test('task new / list / remove', () => {
  const d = path.join(tmp, 'app');
  git(['-c', 'user.name=t', '-c', 'user.email=t@t', 'add', '-A'], d);
  git(['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'init'], d);
  let r = kit(['task', 'new', 'T001'], d);
  assert.equal(r.status, 0, r.stderr);
  const wt = path.join(tmp, 'app-T001');
  assert.ok(exists(wt, 'AGENTS.md'));
  assert.equal(git(['branch', '--show-current'], wt).stdout.trim(), 'task/T001');
  assert.ok(r.stdout.includes('分支 task/T001'), r.stdout);
  assert.ok(kit(['task', 'list'], d).stdout.includes('app-T001'));
  assert.notEqual(kit(['task', 'new', 'T001'], d).status, 0, '重复创建应失败');
  assert.notEqual(kit(['task', 'new', '../evil'], d).status, 0, '非法 ID 应被拒绝');
  r = kit(['task', 'remove', 'T001'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!exists(wt));
});

test('doctor：完整项目通过，空目录报错', () => {
  const ok = kit(['doctor', 'app']);
  assert.equal(ok.status, 0, ok.stdout);
  fs.mkdirSync(path.join(tmp, 'empty'));
  assert.notEqual(kit(['doctor', 'empty']).status, 0);
});

test('doctor 任务流程：直接做在主分支、混合提交、未合并的任务分支都会警告', () => {
  const d = path.join(tmp, 'flow');
  assert.equal(kit(['init', 'flow']).status, 0);
  const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
  g(['add', '-A']); g(['commit', '-qm', 'init']);
  g(['branch', '-M', 'main']);
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| T001 | 示例 | REVIEW | 无 | x | x | |' + String.fromCharCode(10));
  g(['commit', '-qam', 'feat(T001): a; docs(T002): b']);
  let out = kit(['doctor', 'flow']).stdout;
  assert.ok(out.includes('没有 task/T001 分支'), out);
  assert.ok(out.includes('同时涉及 T001、T002'), out);
  g(['switch', '-qc', 'task/T001']);
  fs.writeFileSync(path.join(d, 'x.txt'), 'x');
  g(['add', '-A']); g(['commit', '-qm', 'docs(T001): review']);
  g(['switch', '-q', 'main']);
  out = kit(['doctor', 'flow']).stdout;
  assert.ok(out.includes('task/T001 比 main 多 1 个提交'), out);
  assert.ok(!out.includes('没有 task/T001 分支'), out);
  assert.equal(kit(['doctor', 'flow']).status, 0, '流程警告不应让 doctor 失败');
  g(['merge', '-q', '--no-ff', '-m', 'merge', 'task/T001']);
  out = kit(['doctor', 'flow']).stdout;
  assert.ok(out.includes('已合并进 main：task/T001'), out);
  g(['switch', '-qc', 'task/T009']);
  assert.ok(!kit(['doctor', 'flow']).stdout.includes('task/T009 '), '当前所在的任务分支不算残留');
});

test('回归：派单基准、多 ID scope、非标准任务编号、清理提示', () => {
  const d = path.join(tmp, 'reg');
  assert.equal(kit(['init', 'reg']).status, 0);
  const g = (a, cwd = d) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], cwd);
  g(['add', '-A']); g(['commit', '-qm', 'init']); g(['branch', '-M', 'main']);
  // 从 release/next 新建任务：基准应是实际起点，而不是「主分支」
  g(['switch', '-qc', 'release/next']);
  let r = kit(['task', 'new', 'T123'], d);
  assert.equal(r.status, 0, r.stderr);
  const sha = g(['rev-parse', '--short=12', 'HEAD']).stdout.trim();
  assert.ok(r.stdout.includes('基准 ' + sha + '，即创建时的 release/next'), r.stdout);
  assert.ok(!r.stdout.includes('基准 主分支'), r.stdout);
  // 显式 --base 优先
  r = kit(['task', 'new', 'T124', '--base', 'main'], d);
  assert.ok(r.stdout.includes('，即创建时的 main'), r.stdout);
  // 相对引用要固定成提交号：在任务 worktree 里提交后，按提示的基准仍能看到改动
  r = kit(['task', 'new', 'T126', '--base', 'HEAD'], d);
  const pinned = r.stdout.match(/基准 ([0-9a-f]{12})，即创建时的 HEAD/)?.[1];
  assert.ok(pinned, r.stdout);
  const wt6 = path.join(tmp, 'reg-T126');
  fs.writeFileSync(path.join(wt6, 't126.txt'), 'x');
  g(['add', '-A'], wt6); g(['commit', '-qm', 'feat(T126): x'], wt6);
  assert.equal(g(['diff', '--name-only', pinned + '...task/T126'], wt6).stdout.trim(), 't126.txt');
  assert.notEqual(kit(['task', 'new', 'T127', '--base', 'no-such-ref'], d).status, 0, '无法解析的基准应报错');
  assert.ok(!exists(tmp, 'reg-T127') && g(['branch', '--list', 'task/T127']).stdout.trim() === '', '解析失败不应留下分支或目录');
  // 已有分支：不能给出未用于创建的基准
  g(['branch', 'task/T125', 'main']);
  r = kit(['task', 'new', 'T125', '--base', 'release/next'], d);
  assert.ok(r.stdout.includes('基准以任务记录为准') && !r.stdout.includes('基准 release/next'), r.stdout);
  for (const id of ['T123', 'T124', 'T125', 'T126']) kit(['task', 'remove', id], d);
  g(['switch', '-q', 'main']);
  // scope 里列多个 ID
  fs.writeFileSync(path.join(d, 'a.txt'), 'a');
  g(['add', '-A']); g(['commit', '-qm', 'feat(T001,OPS_UI-4): both']);
  fs.writeFileSync(path.join(d, 'b.txt'), 'b');
  g(['add', '-A']); g(['commit', '-qm', 'chore(handoff): only one']);
  // 非标准编号的 REVIEW 任务且没有分支
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| OPS_UI-4 | x | REVIEW | 无 | x | x | |' + String.fromCharCode(10));
  g(['commit', '-qam', 'docs(OPS_UI-4): row']);
  let out = kit(['doctor', 'reg']).stdout;
  assert.ok(out.includes('同时涉及 T001、OPS_UI-4'), out);
  assert.ok(!out.includes('chore(handoff)') && !/同时涉及 handoff/.test(out), out);
  assert.ok(out.includes('任务 OPS_UI-4 为 REVIEW'), out);
  // 已登记的纯字母任务 ID 也要识别混合提交
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| infra | x | TODO | 无 | x | | |' + String.fromCharCode(10) + '| upgrade | x | TODO | 无 | x | | |' + String.fromCharCode(10));
  g(['commit', '-qam', 'feat(infra,upgrade): two tracked tasks']);
  out = kit(['doctor', 'reg']).stdout;
  assert.ok(out.includes('同时涉及 infra、upgrade'), out);
  // 清理提示不把分支名拼进可复制命令
  g(['branch', 'task/review(1)']);
  out = kit(['doctor', 'reg']).stdout;
  assert.ok(out.includes('task/review(1)') && !out.includes('git branch -d task/review(1)'), out);
});

test('task new --no-worktree：只建分支并切换，不建目录', () => {
  const d = path.join(tmp, 'nowt');
  assert.equal(kit(['init', 'nowt']).status, 0);
  const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
  g(['add', '-A']); g(['commit', '-qm', 'init']); g(['branch', '-M', 'main']);
  const branch = () => g(['branch', '--show-current']).stdout.trim();

  let r = kit(['task', 'new', 'T201', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(branch(), 'task/T201');
  assert.ok(!exists(tmp, 'nowt-T201'), '不应创建 worktree 目录');
  assert.ok(r.stdout.includes('没有创建 worktree') && r.stdout.includes('分支 task/T201'), r.stdout);
  assert.ok(r.stdout.includes('即创建时的 main'), r.stdout);
  assert.equal(g(['worktree', 'list']).stdout.trim().split('\n').length, 1, 'worktree 列表里只有主目录');

  // 选项写在 ID 前面也行
  g(['switch', '-q', 'main']);
  r = kit(['task', 'new', '--no-worktree', 'T202'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(branch(), 'task/T202');

  // 分支已存在：直接切过去；已经在该分支：不报错
  g(['switch', '-q', 'main']);
  r = kit(['task', 'new', 'T201', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(branch(), 'task/T201');
  assert.ok(r.stdout.includes('基准以任务记录为准'), r.stdout);
  assert.equal(kit(['task', 'new', 'T201', '--no-worktree'], d).status, 0, '重复执行应幂等');

  // 已跟踪文件有未提交修改：拒绝，不建分支、不切换
  g(['switch', '-q', 'main']);
  fs.appendFileSync(path.join(d, 'AGENTS.md'), 'x');
  r = kit(['task', 'new', 'T203', '--no-worktree'], d);
  assert.notEqual(r.status, 0, '工作区不干净应拒绝');
  assert.ok(r.stderr.includes('未提交'), r.stderr + r.stdout);
  assert.equal(branch(), 'main');
  assert.equal(g(['branch', '--list', 'task/T203']).stdout.trim(), '');
  g(['checkout', '--', 'AGENTS.md']);

  // 未跟踪文件不算脏（比如 .claude/）
  fs.writeFileSync(path.join(d, 'untracked.txt'), 'x');
  assert.equal(kit(['task', 'new', 'T204', '--no-worktree'], d).status, 0);
  g(['switch', '-q', 'main']);

  // 不能和 --dir 同用；remove 没有目录时给出说明
  assert.notEqual(kit(['task', 'new', 'T205', '--no-worktree', '--dir', path.join(tmp, 'x')], d).status, 0);
  r = kit(['task', 'remove', 'T201'], d);
  assert.notEqual(r.status, 0);
  assert.ok((r.stderr + r.stdout).includes('--no-worktree'), r.stderr + r.stdout);
});

test('--no-worktree 回归：不覆盖被忽略的本地文件、选项校验', () => {
  const d = path.join(tmp, 'nowt2');
  assert.equal(kit(['init', 'nowt2']).status, 0);
  const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
  g(['add', '-A']); g(['commit', '-qm', 'init']); g(['branch', '-M', 'main']);
  const branch = () => g(['branch', '--show-current']).stdout.trim();
  const branches = () => g(['branch', '--format=%(refname:short)']).stdout.trim();

  // 目标分支跟踪了 local-data.txt，而 main 上它被忽略且有不同的本地内容
  g(['switch', '-qc', 'fixture-base']);
  fs.writeFileSync(path.join(d, 'local-data.txt'), 'from-branch');
  g(['add', '-f', 'local-data.txt']); g(['commit', '-qm', 'track local-data']);
  g(['switch', '-q', 'main']);
  fs.appendFileSync(path.join(d, '.gitignore'), 'local-data.txt' + String.fromCharCode(10));
  g(['add', '-A']); g(['commit', '-qm', 'ignore local-data']);
  fs.writeFileSync(path.join(d, 'local-data.txt'), 'my-local-content');
  const before = branches();

  let r = kit(['task', 'new', 'T301', '--no-worktree', '--base', 'fixture-base'], d);
  assert.notEqual(r.status, 0, '会覆盖被忽略文件时应拒绝');
  assert.equal(read(d, 'local-data.txt'), 'my-local-content', '本地内容不能被覆盖');
  assert.equal(branch(), 'main');
  assert.equal(branches(), before, '失败后不应多出分支');

  // 已有分支同样不能覆盖
  g(['branch', 'task/T302', 'fixture-base']);
  r = kit(['task', 'new', 'T302', '--no-worktree'], d);
  assert.notEqual(r.status, 0);
  assert.equal(read(d, 'local-data.txt'), 'my-local-content');
  assert.equal(branch(), 'main');

  // 选项校验：list 不接受 --no-worktree；--dir 空值或缺值报错而不是抛异常；按“出现与否”判断互斥
  r = kit(['task', 'list', '--no-worktree'], d);
  assert.notEqual(r.status, 0);
  r = kit(['task', 'new', 'T303', '--no-worktree', '--dir'], d);
  assert.notEqual(r.status, 0, '裸 --dir 与 --no-worktree 同用应报参数错误');
  assert.ok(!(r.stderr + r.stdout).includes('TypeError'), r.stderr);
  r = kit(['task', 'new', 'T303', '--no-worktree', '--dir='], d);
  assert.notEqual(r.status, 0, '空的 --dir 也算与 --no-worktree 同用或缺值');
  assert.equal(branch(), 'main');
  assert.ok(!branches().includes('task/T303'), '校验失败不应建分支');
  r = kit(['task', 'new', 'T304', '--dir'], d);
  assert.notEqual(r.status, 0);
  assert.ok(!(r.stderr + r.stdout).includes('TypeError'), '缺值应给出明确报错而不是抛异常：' + r.stderr);
  r = kit(['task', 'new', 'T305', '--base'], d);
  assert.notEqual(r.status, 0);
  assert.ok(!(r.stderr + r.stdout).includes('TypeError'), r.stderr);

  // post-checkout 钩子失败：git 返回非零，但分支已切换。提示必须如实说明，不能说“未做任何改动”
  const hook = path.join(d, '.git', 'hooks', 'post-checkout');
  fs.writeFileSync(hook, '#!/bin/sh' + String.fromCharCode(10) + 'exit 42' + String.fromCharCode(10));
  fs.chmodSync(hook, 0o755);
  const probe = g(['switch', '-qc', 'hook-probe']);
  if (probe.status !== 0) { // 钩子确实在这个环境里生效了才测（有的沙箱里 sh 起不来）
    g(['switch', '-q', 'main']);
    g(['branch', '-D', 'hook-probe']);
    r = kit(['task', 'new', 'T306', '--no-worktree'], d);
    assert.notEqual(r.status, 0, '钩子失败时应返回非零');
    assert.equal(branch(), 'task/T306', '钩子失败时分支其实已切换');
    assert.ok((r.stderr + r.stdout).includes('已经切换到 task/T306'), r.stderr + r.stdout);
    assert.ok(!(r.stderr + r.stdout).includes('未做任何改动'), r.stderr + r.stdout);
    g(['switch', '-q', 'main']);
  } else {
    g(['switch', '-q', 'main']);
    g(['branch', '-D', 'hook-probe']);
  }
  // worktree 模式的钩子失败：worktree 已登记并检出分支，不能把分支删掉，HEAD 必须仍然有效
  fs.writeFileSync(hook, '#!/bin/sh' + String.fromCharCode(10) + 'exit 42' + String.fromCharCode(10));
  fs.chmodSync(hook, 0o755);
  const probe2 = g(['switch', '-qc', 'hook-probe2']);
  g(['switch', '-q', 'main']);
  g(['branch', '-D', 'hook-probe2']);
  if (probe2.status !== 0) {
    r = kit(['task', 'new', 'T307'], d);
    assert.notEqual(r.status, 0, '钩子失败时应返回非零');
    assert.equal(g(['show-ref', '--verify', '--quiet', 'refs/heads/task/T307']).status, 0, '分支不能被删');
    const wt307 = path.resolve(d, '..', path.basename(d) + '-T307');
    assert.ok(g(['worktree', 'list', '--porcelain']).stdout.includes('branch refs/heads/task/T307'), 'worktree 仍已登记');
    assert.equal(spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: wt307 }).status, 0, 'worktree 的 HEAD 必须有效');
    assert.ok((r.stderr + r.stdout).includes('worktree 已建成'), r.stderr + r.stdout);
    fs.rmSync(hook);
    // 分支已被另一 worktree 检出：再用 --dir 指向别的目录，必须报占用路径，不能说“已建成”，且不创建目录、不删分支
    const other = path.join(path.dirname(d), path.basename(d) + '-other');
    r = kit(['task', 'new', 'T307', '--dir', other], d);
    assert.notEqual(r.status, 0);
    assert.ok(!(r.stderr + r.stdout).includes('worktree 已建成'), r.stderr + r.stdout);
    assert.ok((r.stderr + r.stdout).includes('已被另一个 worktree 检出'), r.stderr + r.stdout);
    assert.ok(!fs.existsSync(other), '没建成的目录不应存在');
    assert.equal(g(['show-ref', '--verify', '--quiet', 'refs/heads/task/T307']).status, 0, '分支仍在');
    g(['worktree', 'remove', '--force', wt307]);
  }
  if (fs.existsSync(hook)) fs.rmSync(hook);

  // 更新 HEAD 失败（另一个 git 进程持有 HEAD.lock）：分支没变，但文件和暂存区可能已被改成目标分支的内容。
  // 提示不能保证“没改动”，要让用户去看 git status。
  g(['reset', '-q', '--hard', 'main']);
  g(['switch', '-qc', 'task/T307']);
  fs.writeFileSync(path.join(d, 'tracked307.txt'), 'on-task-branch');
  g(['add', 'tracked307.txt']); g(['commit', '-qm', 'task branch version']);
  g(['switch', '-q', 'main']);
  fs.writeFileSync(path.join(d, 'tracked307.txt'), 'on-main');
  g(['add', 'tracked307.txt']); g(['commit', '-qm', 'main version']);
  const lock = path.join(d, '.git', 'HEAD.lock');
  fs.writeFileSync(lock, '');
  r = kit(['task', 'new', 'T307', '--no-worktree'], d);
  fs.rmSync(lock, { force: true });
  assert.notEqual(r.status, 0, '更新 HEAD 失败应返回非零');
  assert.equal(branch(), 'main', '分支应保持不变');
  const out = r.stderr + r.stdout;
  assert.ok(out.includes('git status'), '应提示检查 git status：' + out);
  assert.ok(!out.includes('未做任何改动'), '不能保证没有改动：' + out);
  g(['reset', '-q', '--hard', 'main']);
});

test('task new 不写 ID：自动编号并告诉用户', () => {
  const d = path.join(tmp, 'auto');
  assert.equal(kit(['init', 'auto']).status, 0);
  const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
  g(['add', '-A']); g(['commit', '-qm', 'init']); g(['branch', '-M', 'main']);
  const branch = () => g(['branch', '--show-current']).stdout.trim();

  // 没有任何任务时从 T001 开始；只有模板 T000 不算已用
  let r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(branch(), 'task/T001');
  assert.ok(r.stdout.includes('任务 ID：T001') && r.stdout.includes('自动分配'), r.stdout);
  assert.ok(r.stdout.includes('还没有任务记录') && r.stdout.includes('docs/ai/TASKS.md'), r.stdout);

  // 再来一个：已有 task/T001 分支（还没登记到总表）也要避开
  g(['switch', '-q', 'main']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：T002'), r.stdout);
  assert.equal(branch(), 'task/T002');

  // 手动指定的大编号之后继续递增；总表和详情文件里登记的也算
  g(['switch', '-q', 'main']);
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| T009 | x | DONE | 无 | x | | |' + String.fromCharCode(10));
  g(['commit', '-qam', 'docs(T009): row']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：T010'), '位数与已有一致，T009 之后是 T010：' + r.stdout);
  g(['switch', '-q', 'main']);

  // 显式指定 ID 不受影响，也不标“自动分配”
  r = kit(['task', 'new', 'T050', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：T050') && !r.stdout.includes('自动分配'), r.stdout);
  g(['switch', '-q', 'main']);

  // worktree 模式同样支持自动编号（T050 是 branch，已用）
  r = kit(['task', 'new'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T051') && r.stdout.includes('自动分配'), r.stdout);
  assert.ok(exists(tmp, 'auto-T051'), '应创建对应的 worktree');
  assert.notEqual(kit(['task', 'remove'], d).status, 0, 'remove 仍然必须写 ID');

  // 其他前缀：项目自己用 OPS- 编号时沿用
  const e = path.join(tmp, 'auto2');
  assert.equal(kit(['init', 'auto2']).status, 0);
  const g2 = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], e);
  g2(['add', '-A']); g2(['commit', '-qm', 'init']);
  fs.appendFileSync(path.join(e, 'docs/ai/TASKS.md'), ['| OPS-7 | x | DONE | 无 | x | | |', '| OPS-12 | x | TODO | 无 | x | | |', ''].join(String.fromCharCode(10)));
  g2(['commit', '-qam', 'docs: rows']);
  r = kit(['task', 'new', '--no-worktree'], e);
  assert.ok(r.stdout.includes('任务 ID：OPS-13'), r.stdout);
});

test('task new 自动编号的边界：起点记录、同名引用、文件名、重复计票、大整数', () => {
  const NL = String.fromCharCode(10);
  const mk = (name) => {
    const d = path.join(tmp, name);
    assert.equal(kit(['init', name]).status, 0);
    const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
    g(['add', '-A']); g(['commit', '-qm', 'init']); g(['branch', '-M', 'main']);
    return { d, g, branch: () => g(['branch', '--show-current']).stdout.trim() };
  };

  // 1. --base 指向别的分支：那边已登记的编号不能重用（当前分支是缺这条记录的旧分支）
  let { d, g, branch } = mk('edge1');
  g(['branch', 'old']);
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| T001 | x | DONE | 无 | x | | |' + NL);
  fs.writeFileSync(path.join(d, 'docs/ai/tasks/T001.md'), '# T001');
  g(['add', '-A']); g(['commit', '-qm', 'docs(T001): record']);
  g(['switch', '-q', 'old']);
  let r = kit(['task', 'new', '--no-worktree', '--base', 'main'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T002'), '不能重用 main 上已登记的 T001：' + r.stdout);
  assert.equal(branch(), 'task/T002');
  g(['switch', '-q', 'old']);
  r = kit(['task', 'new', '--base', 'main'], d); // worktree 模式
  assert.ok(r.stdout.includes('任务 ID：T003'), r.stdout);

  // 2. 同名分支和标签、只有标签、大小写不同的分支：不能漏计，也不能切进已有分支后还说“自动分配”
  ({ d, g, branch } = mk('edge2'));
  g(['branch', 'task/T001']); g(['tag', 'task/T001']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T002'), r.stdout);
  assert.equal(branch(), 'task/T002');
  g(['switch', '-q', 'main']);
  g(['tag', 'task/T005']); // 只有标签
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T006'), r.stdout);
  g(['switch', '-q', 'main']);
  g(['branch', 'task/t010']); // Windows 上与 task/T010 是同一个引用
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const got = (r.stdout.match(/任务 ID：(\S+)/) || [])[1] || '';
  assert.ok(got && !['t010', 't001', 't002', 't006'].includes(got.toLowerCase()), '不能撞已有分支（不分大小写）：' + r.stdout);
  assert.ok(r.stdout.includes('自动分配'), r.stdout);

  // 3. 文件名：Markdown 模式只认 <ID>.md 文件，不认 .txt 和目录；无标题的 backlog 文件也要认
  ({ d, g, branch } = mk('edge3'));
  fs.writeFileSync(path.join(d, 'docs/ai/tasks/T003.md'), '# T003');
  fs.writeFileSync(path.join(d, 'docs/ai/tasks/T099.txt'), 'x');
  fs.mkdirSync(path.join(d, 'docs/ai/tasks/T100'));
  fs.writeFileSync(path.join(d, 'docs/ai/tasks/T100/README.md'), 'x');
  g(['add', '-A']); g(['commit', '-qm', 'files']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：T004'), '.txt 和目录不能计入：' + r.stdout);
  const e3 = mk('edge3b');
  fs.mkdirSync(path.join(e3.d, 'backlog', 'tasks'), { recursive: true });
  fs.writeFileSync(path.join(e3.d, 'backlog', 'tasks', 'task-1.md'), 'x');
  fs.writeFileSync(path.join(e3.d, 'backlog', 'tasks', 'notes.txt'), 'x');
  e3.g(['add', '-A']); e3.g(['commit', '-qm', 'backlog']);
  fs.writeFileSync(path.join(e3.d, '.ai-kit.json'), JSON.stringify({ kitVersion: '0.2.2', tasks: 'backlog' }));
  e3.g(['commit', '-qam', 'cfg']);
  r = kit(['task', 'new', '--no-worktree'], e3.d);
  assert.ok(r.stdout.includes('任务 ID：task-2'), '无标题的 task-1.md 要计入：' + r.stdout);

  // 4. 同一个任务出现在多个来源只算一个：task-7 文件 + task/task-7 分支 + task/T004 分支 → 两个前缀各一票，T 优先
  ({ d, g, branch } = mk('edge4'));
  fs.mkdirSync(path.join(d, 'backlog', 'tasks'), { recursive: true });
  fs.writeFileSync(path.join(d, 'backlog', 'tasks', 'task-7 - Foo.md'), 'x');
  g(['rm', '-q', 'docs/ai/tasks/T000-template.md']);
  g(['add', '-A']); g(['commit', '-qm', 'backlog file']);
  g(['branch', 'task/task-7']); g(['branch', 'task/T004']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：T005'), '重复计票会选错前缀：' + r.stdout);

  // 5. 超过安全整数的编号：BigInt 递增，位宽保留
  ({ d, g, branch } = mk('edge5'));
  g(['branch', 'task/T9007199254740992']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T9007199254740993'), r.stdout);
  assert.equal(branch(), 'task/T9007199254740993');
});

test('task new 自动编号的第二轮边界：默认起点、大表、大小写计票、引用路径冲突、非目录', () => {
  const NL = String.fromCharCode(10);
  const mk = (name) => {
    const d = path.join(tmp, name);
    assert.equal(kit(['init', name]).status, 0);
    const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
    g(['add', '-A']); g(['commit', '-qm', 'init']); g(['branch', '-M', 'main']);
    return { d, g, branch: () => g(['branch', '--show-current']).stdout.trim() };
  };

  // 1. 默认起点：同名标签 main 指向旧提交，新任务分支仍要从当前 HEAD 切出
  let { d, g, branch } = mk('r2a');
  g(['tag', 'main']); // 标签 main 指向 init 提交
  fs.writeFileSync(path.join(d, 'new.txt'), 'x');
  g(['add', '-A']); g(['commit', '-qm', 'second']);
  const head = g(['rev-parse', 'HEAD']).stdout.trim();
  let r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(g(['rev-parse', 'HEAD']).stdout.trim(), head, '新分支必须从执行前的 HEAD 切出，不能被同名标签替换');
  assert.ok(r.stdout.includes(head.slice(0, 12)), '提示里的基准要是真实起点：' + r.stdout);
  g(['switch', '-q', 'main']);
  r = kit(['task', 'new'], d); // worktree 模式
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(g(['rev-parse', 'task/T002']).stdout.trim(), head, 'worktree 模式的新分支也要从 HEAD 切出');

  // 2. 超过 1MB 的基准任务表：不能因为输出缓冲不够就静默跳过
  ({ d, g, branch } = mk('r2b'));
  g(['branch', 'old']);
  const filler = ('| note | ' + 'x'.repeat(40) + ' |' + NL).repeat(26000); // 约 1.2MB
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| T001 | x | DONE | 无 | x | | |' + NL + filler);
  g(['commit', '-qam', 'big table']);
  assert.ok(fs.statSync(path.join(d, 'docs/ai/TASKS.md')).size > 1024 * 1024);
  g(['switch', '-q', 'old']);
  r = kit(['task', 'new', '--no-worktree', '--base', 'main'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T002'), '大表里已登记的 T001 不能被跳过：' + r.stdout.slice(0, 300));

  // 3. 大小写不同的同一编号只算一票：T004、OPS-7 和分支 task/ops-7 → 两个前缀各一票，T 优先
  ({ d, g, branch } = mk('r2c'));
  g(['rm', '-q', 'docs/ai/tasks/T000-template.md']);
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| T004 | x | DONE | 无 | x | | |' + NL + '| OPS-7 | x | DONE | 无 | x | | |' + NL);
  g(['commit', '-qam', 'rows']);
  g(['branch', 'task/ops-7']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：T005'), '大小写不同的同一任务不能算两票：' + r.stdout);

  // 4. 引用路径冲突：已有 task/T001/spike 时不能再建 task/T001；已有 task 分支要给明确的中文错误
  ({ d, g, branch } = mk('r2d'));
  g(['branch', 'task/T001/spike']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T002'), '要跳过路径冲突的 T001：' + r.stdout);
  g(['switch', '-q', 'main']);
  g(['branch', 'Task/T050']); // Windows 上与 task/T050 同一路径；Linux 上只是另一个分支
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const got = (r.stdout.match(/任务 ID：(\S+)/) || [])[1] || '';
  assert.ok(got && got.toLowerCase() !== 't050', '不能撞 Task/T050：' + r.stdout);
  ({ d, g, branch } = mk('r2e'));
  g(['branch', 'task']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.notEqual(r.status, 0);
  assert.ok((r.stderr + r.stdout).includes('名为 task 的分支'), r.stderr + r.stdout);
  assert.equal(branch(), 'main');

  // 6. 显式 --base 的短名同时是标签和分支：分支优先（旧实现会用旧标签的提交，还会重用分支上登记的 T001）
  ({ d, g, branch } = mk('r2g'));
  g(['tag', 'main']); // 标签 main 指向 init 提交
  g(['branch', 'old']);
  const initSha = g(['rev-parse', 'HEAD']).stdout.trim();
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| T001 | x | DONE | 无 | x | | |' + NL);
  fs.writeFileSync(path.join(d, 'docs/ai/tasks/T001.md'), '# T001');
  g(['add', '-A']); g(['commit', '-qm', 'docs(T001): record']);
  const mainTip = g(['rev-parse', 'refs/heads/main']).stdout.trim();
  assert.notEqual(mainTip, initSha);
  g(['switch', '-q', 'old']);
  r = kit(['task', 'new', '--no-worktree', '--base', 'main'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T002'), '不能重用 main 分支上登记的 T001：' + r.stdout);
  assert.equal(g(['rev-parse', 'task/T002']).stdout.trim(), mainTip, '新分支要从 main 分支（不是同名标签）切出');
  g(['switch', '-q', 'old']);
  r = kit(['task', 'new', '--base', 'main'], d); // worktree 模式
  assert.ok(r.stdout.includes('任务 ID：T003'), r.stdout);
  assert.equal(g(['rev-parse', 'task/T003']).stdout.trim(), mainTip);
  // 用完整引用、提交号、表达式时照旧：完整引用等同分支；提交号和 HEAD~N 不被当成分支名
  r = kit(['task', 'new', '--base', 'refs/heads/main'], d);
  assert.equal(g(['rev-parse', 'task/T004']).stdout.trim(), mainTip);
  r = kit(['task', 'new', '--base', initSha], d);
  assert.equal(g(['rev-parse', 'task/T005']).stdout.trim(), initSha, '提交号照常使用');
  r = kit(['task', 'new', '--base', 'refs/tags/main'], d);
  assert.equal(g(['rev-parse', 'task/T006']).stdout.trim(), initSha, '明确写标签引用时就用标签');
  for (const id of ['T003', 'T004', 'T005', 'T006']) kit(['task', 'remove', id], d);

  // 7. 明确写的完整引用 / 完整提交号，不能被碰巧同名的本地分支覆盖
  ({ d, g, branch } = mk('r2h'));
  const oldSha = g(['rev-parse', 'HEAD']).stdout.trim();
  g(['tag', 'main']); // 标签 main → 旧提交
  fs.writeFileSync(path.join(d, 'n.txt'), 'x');
  g(['add', '-A']); g(['commit', '-qm', 'second']);
  const newSha = g(['rev-parse', 'HEAD']).stdout.trim();
  g(['branch', 'refs/tags/main', newSha]); // 本地分支名恰好等于完整标签引用，指向新提交
  g(['branch', oldSha, newSha]); // 本地分支名恰好等于旧提交的完整提交号，指向新提交
  r = kit(['task', 'new', '--no-worktree', '--base', 'refs/tags/main'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(g(['rev-parse', 'refs/heads/task/T001']).stdout.trim(), oldSha, '完整标签引用要指向标签（旧提交），不能被同名分支覆盖');
  g(['switch', '-q', 'main']);
  r = kit(['task', 'new', '--base', 'refs/tags/main'], d); // worktree 模式
  assert.equal(g(['rev-parse', 'refs/heads/task/T002']).stdout.trim(), oldSha, 'worktree 模式同样');
  r = kit(['task', 'new', '--base', oldSha], d);
  assert.equal(g(['rev-parse', 'refs/heads/task/T003']).stdout.trim(), oldSha, '完整提交号要当对象 ID，不能被同名分支覆盖');
  r = kit(['task', 'new', '--no-worktree', '--base', oldSha], d);
  assert.equal(g(['rev-parse', 'refs/heads/task/T004']).stdout.trim(), oldSha);
  for (const id of ['T002', 'T003']) kit(['task', 'remove', id], d);

  // 5. 扫描目标是普通文件而不是目录：不能抛 ENOTDIR 栈，照常编号
  ({ d, g, branch } = mk('r2f'));
  fs.mkdirSync(path.join(d, 'backlog'));
  fs.writeFileSync(path.join(d, 'backlog', 'tasks'), 'i am a file');
  g(['add', '-A']); g(['commit', '-qm', 'file named tasks']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!(r.stderr + r.stdout).includes('ENOTDIR'), r.stderr);
  assert.ok(r.stdout.includes('任务 ID：T001'), r.stdout);
});

test('task new 不写 ID：Backlog.md 模式用 task-N', () => {
  const d = path.join(tmp, 'auto3');
  fs.mkdirSync(path.join(d, 'backlog', 'tasks'), { recursive: true });
  fs.writeFileSync(path.join(d, 'backlog', 'tasks', 'task-7 - Foo.md'), 'x');
  assert.equal(kit(['init', 'auto3']).status, 0);
  const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
  g(['add', '-A']); g(['commit', '-qm', 'init']);
  const r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('任务 ID：task-8'), r.stdout);
  assert.ok(!r.stdout.includes('还没有任务记录'), 'Backlog 模式的任务记录由 backlog 管，不提示登记总表');
});

// 真实 backlog init（1.57.4）联调发现：任务前缀可自定义（backlog init --task-prefix ops --zero-padded-ids 3，
// 卡片是 ops-001 - 标题.md，ID 为 OPS-001），statuses 默认只有 To Do / In Progress / Done。
test('Backlog.md 联调回归：自定义前缀、补零、空项目起点、statuses 体检', () => {
  const mkBl = (name, cfgYaml, files) => {
    const d = path.join(tmp, name);
    fs.mkdirSync(path.join(d, 'backlog', 'tasks'), { recursive: true });
    fs.writeFileSync(path.join(d, 'backlog', 'config.yml'), cfgYaml);
    for (const f of files) fs.writeFileSync(path.join(d, 'backlog', 'tasks', f), 'x');
    assert.equal(kit(['init', name, '--tasks', 'backlog']).status, 0);
    const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
    g(['add', '-A']); g(['commit', '-qm', 'init']);
    return d;
  };
  const std = 'statuses: ["TODO", "READY", "IN_PROGRESS", "REVIEW", "CHANGES_REQUESTED", "BLOCKED", "DONE"]\n';
  // 1. 已有自定义前缀的卡片：继续用这个前缀（旧实现只认 task-N，会得到 task-1）
  let d = mkBl('bl1', 'task_prefix: "ops"\nzero_padded_ids: 3\n' + std, ['ops-001 - 卡片.md']);
  let r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('任务 ID：ops-002'), r.stdout);
  // 2. 还没有卡片的空项目：用 config.yml 的前缀和补零位数
  d = mkBl('bl2', 'task_prefix: "ops"\nzero_padded_ids: 3\n' + std, []);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('任务 ID：ops-001'), r.stdout);
  // 3. 没有 config.yml 时仍是默认的 task-1
  d = path.join(tmp, 'bl3');
  assert.equal(kit(['init', 'bl3', '--tasks', 'backlog']).status, 0);
  git(['-c', 'user.name=t', '-c', 'user.email=t@t', 'add', '-A'], d); git(['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'i'], d);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：task-1'), r.stdout);
  // 4. doctor：statuses 还是 Backlog.md 默认值时警告（AI 没法把任务设成 READY / REVIEW），改成协议状态后不再警告
  d = mkBl('bl4', 'statuses: ["To Do", "In Progress", "Done"]\n', []);
  r = kit(['doctor', d]);
  assert.ok((r.stdout + r.stderr).includes('statuses 缺少协议状态'), r.stdout);
  fs.writeFileSync(path.join(d, 'backlog', 'config.yml'), std + 'default_status: "TODO"\n');
  r = kit(['doctor', d]);
  assert.ok(!(r.stdout + r.stderr).includes('statuses 缺少协议状态'), r.stdout);
  assert.ok(!(r.stdout + r.stderr).includes('default_status'), r.stdout);
  const warns = (cfg) => { fs.writeFileSync(path.join(d, 'backlog', 'config.yml'), cfg); const o = kit(['doctor', d]); return o.stdout + o.stderr; };
  // 5. YAML 多行列表也要读出来：默认的三个状态 → 警告；协议状态 → 不警告
  assert.ok(warns('statuses:\n  - To Do\n  - In Progress\n  - Done\ndefault_status: "TODO"\n').includes('statuses 缺少协议状态'));
  const multi = 'statuses:\n' + ['TODO', 'READY', 'IN_PROGRESS', 'REVIEW', 'CHANGES_REQUESTED', 'BLOCKED', 'DONE'].map((s) => `  - ${s}\n`).join('');
  let out = warns(multi + 'default_status: "TODO"\n');
  assert.ok(!out.includes('statuses') && !out.includes('default_status'), out);
  // 6. 状态改对了但 default_status 还是 To Do：新卡不会是 TODO，要警告
  assert.ok(warns(std + 'default_status: "To Do"\n').includes('default_status 是 "To Do"'));
  assert.ok(warns(std).includes('default_status 是 未设置'));
  // 7. 读不出 statuses / 找不到 config.yml：明确提示，不能静默通过
  assert.ok(warns('project_name: "x"\ndefault_status: "TODO"\n').includes('读不出'));
  // 键后带行尾注释的多行列表也要读出来（Backlog.md 照常可用），不能误报“读不出”
  out = warns('statuses: # protocol states\n' + ['TODO', 'READY', 'IN_PROGRESS', 'REVIEW', 'CHANGES_REQUESTED', 'BLOCKED', 'DONE'].map((s) => `  - ${s}\n`).join('') + 'default_status: "TODO"\n');
  assert.ok(!out.includes('读不出') && !out.includes('statuses 缺少'), out);
  assert.ok(warns('statuses: # protocol states\n  - To Do\n  - Done\ndefault_status: "TODO"\n').includes('statuses 缺少协议状态'));
  // 8. 配置缺失要分清：没有 config.yml / 配置在根目录 backlog.config.yml / 只有 .backlog 目录
  fs.rmSync(path.join(d, 'backlog', 'config.yml'));
  out = kit(['doctor', d]).stdout;
  assert.ok(out.includes('没有 backlog/config.yml') && !out.includes('backlog.config.yml'), out);
  fs.writeFileSync(path.join(d, 'backlog.config.yml'), 'project_name: "x"\n');
  out = kit(['doctor', d]).stdout;
  assert.ok(out.includes('配置在根目录的 backlog.config.yml'), out);
  const d2 = path.join(tmp, 'bl6');
  assert.equal(kit(['init', 'bl6', '--tasks', 'backlog']).status, 0);
  fs.mkdirSync(path.join(d2, '.backlog'));
  r = kit(['doctor', d2]);
  assert.notEqual(r.status, 0);
  assert.ok((r.stdout + r.stderr).includes('只找到 .backlog/ 目录'), r.stdout);
});

test('Backlog.md 联调回归：从 Markdown 迁移、修改补零后编号以 Backlog 配置为准', () => {
  // 1. 保留 T001、T002 的 Markdown 历史，切到 ops 前缀 + 三位补零：首卡应是 ops-001（旧实现按记录个数选中 T，得到 T003）
  let d = path.join(tmp, 'bl5');
  assert.equal(kit(['init', 'bl5']).status, 0);
  fs.appendFileSync(path.join(d, 'docs/ai/TASKS.md'), '| T001 | a | DONE | 无 | x | | |\n| T002 | b | DONE | 无 | x | | |\n');
  fs.writeFileSync(path.join(d, 'docs/ai/tasks/T001.md'), '# T001');
  fs.writeFileSync(path.join(d, 'docs/ai/tasks/T002.md'), '# T002');
  fs.mkdirSync(path.join(d, 'backlog'), { recursive: true });
  fs.writeFileSync(path.join(d, 'backlog', 'config.yml'), 'task_prefix: "ops"\nzero_padded_ids: 3\n');
  assert.equal(kit(['update', 'bl5', '--tasks', 'backlog']).status, 0);
  const g = (a) => git(['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], d);
  g(['add', '-A']); g(['commit', '-qm', 'init']);
  const base = g(['branch', '--show-current']).stdout.trim();
  let r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：ops-001'), r.stdout);
  g(['switch', '-q', base]);
  g(['branch', '-D', 'task/ops-001']);
  // 2. 已有 ops-1，config 改成三位补零：下一张是 ops-002（Backlog 按当前配置格式化）
  fs.mkdirSync(path.join(d, 'backlog', 'tasks'), { recursive: true });
  fs.writeFileSync(path.join(d, 'backlog', 'tasks', 'ops-1 - x.md'), 'x');
  g(['add', '-A']); g(['commit', '-qm', 'card']);
  r = kit(['task', 'new', '--no-worktree'], d);
  assert.ok(r.stdout.includes('任务 ID：ops-002'), r.stdout);
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n全部 ${passed} 项通过`);
