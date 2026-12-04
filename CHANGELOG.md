# 更新日志

## 0.2.7 — 2026-12-04

- **移除 Backlog.md 任务模式，只保留 markdown**（决策 0003）。T001–T007 的真实任务全部走 markdown，Backlog 模式只增加剧本例外和维护成本
  - `ai-kit init --tasks backlog` 报错；`--tasks` 只接受 `markdown` / `auto`（等同 markdown）。已有 `backlog/` 目录不再切换模式
  - `.ai-kit.json` 里 `tasks` 不是 `markdown` 的老项目：`update` 和 `doctor` 报错并说明迁移办法（整理进 `docs/ai/TASKS.md` 和 `docs/ai/tasks/`，再改配置）
  - 自动编号不再扫描 `backlog/`，`doctor` 删掉全部 backlog 配置检查和工具检测
  - 模板和剧本（AGENTS.md、规划、审核）去掉 Backlog 说明
- 升级提示：用 markdown 模式的项目只需 `ai-kit update`；用过 `--tasks backlog` 的项目需要先迁移

## 0.2.6 — 2026-12-04

- `ai-kit doctor` 的 Backlog 状态检查：`statuses:` 后面带行尾注释（`statuses: # 说明`）的多行列表不再误报“读不出”
- doctor 区分 Backlog 配置缺失的几种情况：只有 `.backlog/` 没有 `backlog/` 时报错并说明；有 `backlog/` 但没有 `backlog/config.yml` 时警告，配置在根目录 `backlog.config.yml`（`--config-location root`，该选项仍会建空的 `backlog/` 目录）时点明；规划剧本同步说明（来自 T002 复审的两个 P2）

## 0.2.5 — 2026-12-04

- 与真实 Backlog.md（1.57.4）联调（T002），修了两处：
  - 自动编号只认 `task-N` 文件名，`backlog init --task-prefix ops` 的卡片（`ops-001 - 标题.md`，ID 为 OPS-001）被忽略，会错编成 `task-1`。现在认任意字母前缀，并在还没有卡片时按 `backlog/config.yml` 的 `task_prefix` 和 `zero_padded_ids` 起号
  - Backlog.md 默认 statuses 只有 To Do / In Progress / Done，`backlog task edit -s READY` 会被拒绝。`ai-kit doctor` 在 backlog 模式下检查 `backlog/config.yml` 的 statuses，缺协议状态就警告并给出改法；`init --tasks backlog` 的提示也写明了这一步
- Backlog 模式的自动编号以 `backlog/config.yml` 的 `task_prefix` / `zero_padded_ids` 为准，从 Markdown 迁移保留的 T001 等历史不再带偏编号
- `ai-kit doctor` 的状态检查认单行和多行 YAML 列表，并检查 `default_status` 是 TODO；读不出配置或找不到 `backlog/config.yml` 时明确警告；文档写明本版本只支持默认布局（`backlog/` + `backlog/config.yml`）
- 规划剧本补充 Backlog.md 的两项前置设置（改 statuses；推荐 `backlog init --defaults --integration-mode none`，避免 AGENTS.md / CLAUDE.md 末尾追加重复的指令段）
- 联调确认的行为（无需改代码）：`backlog init` 只建 `backlog/config.yml`，第一张卡才建 `tasks/`；`auto_commit` 默认 false，要自己提交；卡片在任务目录里改状态、提交到任务分支，主目录在合并前仍读到旧状态（与 T006 剧本一致）；`ai-kit update` 会保留 backlog 追加的指令段；`backlog task view task-7` 与 `TASK-7` 等价

## 0.2.4 — 2026-12-04

- 未知命令（如 `ai-kit nosuchcmd`）现在报错并退出码 2，之前只打印帮助却返回 0，脚本和 AI 工具会误以为命令成功（Windows 实测 T001 发现）；无参数、`help`、`-h`、`--help` 仍退出 0
- 新增 `test/windows-smoke.ps1`：在 PowerShell 里通过全局 `ai-kit`（`npm link`）跑 init / update / doctor / task 全流程，路径含空格和中文，25 项检查；每次在唯一的临时目录里运行，任一检查失败时退出码为 1

## 0.2.3 — 2026-12-04

- 规划剧本新增「用户只用一句话要求创建任务」：Markdown 模式先运行 `ai-kit task new` 自动分配 ID，进入任务目录再登记并提交；`--no-worktree` 有未提交改动时先提交或 `git stash`；Backlog.md 项目不要先用 ai-kit 取号，先建任务卡、提交，再用卡片 ID 运行 `ai-kit task new <ID>`；READY 要在任务目录里改并提交；明确告诉用户任务 ID、分支和目录。自动编号只适用于 Markdown 任务模式（来自真实使用：在对话里说一句话即可创建任务）
- `docs/workflow.md` 的常用提示词新增「一句话创建任务」

## 0.2.2 — 2026-12-03

- `ai-kit task new` 可以不写 ID：自动编号，创建成功后输出「任务 ID：T006（自动分配）」。规则：从任务总表、`docs/ai/tasks/` 文件名、`task/*` 分支（含已合并未删的）、Backlog.md 任务文件收集已用 ID，取出现最多的前缀（并列时 T 优先），该前缀里最大数字 +1，位数与已有的一致（T009 → T010，task-9 → task-10）；没有任何 ID 时从 T001（backlog 模式 task-1）开始
- 自动编号的取值来源：除了工作目录，还读新分支起点提交里的记录（`--base` 指向别的分支时不重用那边已登记的编号）；分支和标签用完整引用名；只认文件（`<ID>.md`、`task-N.md`、`task-N - 标题.md`）；按规范 ID 去重后再按前缀计票；数字用 BigInt；候选被占用（不分大小写）就继续往后找；自动编号不会进入已有分支
- 自动编号的第二轮加固：新分支的默认起点直接解析 `HEAD`（同名标签不会替换当前分支）；子进程输出缓冲提到 512MB，读取失败停止编号而不是静默跳过；大小写不同的同一编号只算一票；候选编号会避开引用路径冲突（`task/T001/spike`）；`backlog/tasks` 等是普通文件时不再抛 ENOTDIR
- 显式 `--base <名字>`：名字同时是本地分支和标签时，分支优先（用完整引用 `refs/heads/<名字>` 解析）；想用标签就写 `--base refs/tags/<名字>`
- 显式 `--base` 的完整引用（`refs/tags/main`）和完整提交号不再被同名本地分支覆盖；新分支改用 `git update-ref` 按提交号建好后再检出，检出失败会撤掉刚建的分支
- worktree 模式下检出钩子失败时，已检出的任务分支不再被回滚删除，改为报告实际状态
- worktree 创建失败时，只有占用分支的 worktree 就是本次请求的目录才说“已建成”；分支已被别处检出则报告实际占用路径
- 自动编号后提示还没有任务记录，需要在 `docs/ai/TASKS.md` 登记；编号只看已有记录，所以任务记录不要删，用 DONE / BLOCKED 表示结束

## 0.2.1 — 2026-12-03

- `ai-kit task new <ID> --no-worktree`：不建 worktree，只建 `task/<ID>` 分支并在当前目录切过去（任务串行、项目文件很大时用）。已跟踪文件有未提交修改时拒绝；分支已存在则直接切换；不能和 `--dir` 同用；`task remove` 找不到目录时说明原因
- `--no-worktree` 切换分支时不覆盖被 git 忽略的本地文件（`--no-overwrite-ignore`）；`--dir`/`--base` 缺值或空值报错，`--no-worktree` 只许用于 `task new`
- `git switch` 返回非零时只报告能核实的分支状态和 git 原始错误，并提示运行 `git status`：post-checkout 钩子失败（分支已切换）、更新 HEAD 失败（分支没变但文件可能已改）都不再说“未做任何改动”
- AGENTS.md 协议区块、README、workflow 补充何时用 worktree、何时不用

## 0.2.0 — 2026-12-02

来自首个真实项目（Claude 执行 → Codex 审核）的试用反馈。

- `ai-kit doctor` 新增任务流程警告（不影响退出码）：任务在做/待审却没有 task 分支、一个提交混了多个任务 ID、task 分支领先主分支尚未合并、已合并的 task 分支残留（提示 `git branch -d`，不自动删）
- 执行剧本：不要直接在主分支做；已在主分支的任务写明提交号；一个提交只对应一个任务
- 审核剧本：任务在主分支时按提交审；审核记录写在 task 分支；补做执行者没做的验证；沙箱限制要写明；DONE 与合并的区别要写进 HANDOFF
- `ai-kit task new` 的提示语带上目录、分支和基准；workflow 文档说明指派任务要带目录和分支；执行/审核剧本：找不到任务或分支时先停下报告
- 审核/执行剧本区分「应存在的分支找不到」与「实现已在主分支」；`task new` 的审核基准用实际起点；doctor 支持 scope 内多个 ID 和非标准编号，清理提示不再拼分支名
- `task new` 的审核基准固定为提交号（相对引用 HEAD/HEAD~1 在 worktree 里会失真），无法解析时报错；doctor 的混合提交检查认已登记的纯字母任务 ID
- 交接剧本、任务模板：实现和审核分支不同时写明各在哪

## 0.1.0 — 2026-12-02

首个版本。

- 协作协议：AGENTS.md 区块（开工步骤、角色、任务状态、Git 规则、质量底线、决策记录、交接）
- 剧本：规划、执行、审核、交接
- 模板：HANDOFF、决策记录、项目背景、架构、任务总表与任务详情
- CLAUDE.md 通过 `@AGENTS.md` 导入；可选 GEMINI.md 转发给 AGENTS.md
- `ai-kit init`：安装到新项目或已有项目（合并已有 AGENTS.md / CLAUDE.md）
- `ai-kit update`：只替换 kit 管理的区块和剧本
- `ai-kit task new / list / remove`：按任务创建 git worktree
- `ai-kit doctor`：检查项目文件、Git 状态和已安装的 AI 工具
