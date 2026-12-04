# AGENTS.md

<!-- ai-kit:begin -->
## 多 AI 协作协议

> 本区块由 ai-dev-kit 管理，请勿手动修改；运行 `ai-kit update` 获取新版本。项目自己的规则写在下方「项目信息」。

本项目由多个 AI 工具（Claude Code、Codex、Cursor、Antigravity 等）轮流开发。你看不到其他工具的聊天记录。
**仓库里的文件是唯一的共享记忆：没有写进仓库的结论，对下一位来说等于不存在。**

### 1. 开始工作前（每次新会话都要做）

1. 读本文件下方的「项目信息」。
2. 读 `docs/ai/HANDOFF.md`：当前状态、上一位留下的下一步和风险。
3. 找到要做的任务（见第 3 节），读描述、验收标准和已有记录。
4. 只按需读取 `docs/ai/context/` 和 `docs/ai/decisions/` 中与任务相关的文件，不重复做全项目分析。
5. 运行 `git status` 和 `git log --oneline -10`，确认所在分支和未提交的修改。

用户没有指定任务时，先汇报 HANDOFF 中的「下一步」，再询问要做什么。

### 2. 角色与剧本

| 角色 | 何时 | 照做 |
|---|---|---|
| 规划 | 新需求、方案设计、拆任务 | `docs/ai/playbooks/plan.md` |
| 执行 | 任务状态为 READY | `docs/ai/playbooks/execute.md` |
| 审核 | 任务状态为 REVIEW | `docs/ai/playbooks/review.md` |
| 交接 | 每次结束前，必做 | `docs/ai/playbooks/handoff.md` |

用户没说角色时：有 READY 任务 → 执行；有 REVIEW 任务 → 审核；都没有 → 规划。
同一个任务，执行者和审核者尽量不是同一个工具或模型。

### 3. 任务记录

- 项目里有 `backlog/` 目录：用 Backlog.md 管理任务（MCP 工具或 `backlog` 命令）。过程写进任务的 Implementation Plan / Notes，完成后写 Final Summary。
- 没有 `backlog/`：用 `docs/ai/TASKS.md`（总表）+ `docs/ai/tasks/<ID>.md`（详情）。

状态流转：`TODO → READY → IN_PROGRESS → REVIEW → DONE`，另有 `BLOCKED`、`CHANGES_REQUESTED`。

- 只有规划者或用户能把任务设为 READY；只有审核者或用户能设为 DONE。
- 一个任务同一时间只由一个工具执行。开始时在任务里写明 `执行者: <工具名>`。

### 4. Git 规则

- 每个任务一个分支 `task/<ID>`；并行开发时每个任务一个 worktree（`ai-kit task new`）；任务串行、项目文件很大时用 `ai-kit task new --no-worktree`，只建分支并在当前目录切过去。不写 ID 时自动取下一个编号（如 T005），创建成功后会告诉你，再到任务记录里登记。
- 提交信息格式：`<type>(<ID>): <描述> [agent:<工具名>]`，例如 `feat(T003): 新增用户列表接口 [agent:codex]`。
- 未经用户在当前会话明确授权，禁止：force push、删除分支、`reset --hard`、推送远程、合并到主分支、部署。
- 不改与当前任务无关的文件，不覆盖别人未提交的修改。

### 5. 质量底线

- 没有实际运行过的测试，不得写「通过」。写清运行了什么命令、结果如何。
- 不擅自引入新依赖，不改已确认的需求和架构。发现方案有问题：把任务标为 BLOCKED，写明原因，交回规划者。
- 密码、Token、API Key 不得写入代码和任何文档。

### 6. 记录决定

- 影响后续工作的决定（选型、架构、约定、被放弃的方案及原因）写成 `docs/ai/decisions/NNNN-标题.md`，格式见 `0000-template.md`。
- 项目背景或架构有变化时，同步更新 `docs/ai/context/`。

### 7. 结束前（必做）

按 `docs/ai/playbooks/handoff.md` 更新任务记录和 `docs/ai/HANDOFF.md`，然后提交。
上下文快满或额度快用完时，**先交接，再停下**。
<!-- ai-kit:end -->

## 项目信息

> 以下由项目自行维护。所有 AI 工具都会读到这里，项目约定写在这里，不要写进某个工具私有的配置或记忆。

### 概述

ai-dev-kit：可插拔的多 AI 工具协同开发框架。它本身是一个零依赖的 Node CLI（`ai-kit`）加一套模板，把协作协议装进其他项目。设计原则见 `docs/architecture.md`。

### 技术栈

- Node.js ≥ 18，ES Module，**不引入任何 npm 依赖**
- 主力环境和验收环境是 Windows；macOS、Linux 不做实测，不作为验收项（见决策 0002）。代码仍尽量避免平台专有写法，但不保证
- 文档和模板用中文

### 常用命令

| 用途 | 命令 |
|---|---|
| 安装依赖 | 无需安装 |
| 本地运行 | `node bin/ai-kit.mjs <命令>`，或 `npm link` 后直接 `ai-kit` |
| 测试 | `npm test` |
| Lint / 格式化 | 暂无 |
| 构建 | 无需构建 |

### 目录结构

| 路径 | 内容 |
|---|---|
| `bin/ai-kit.mjs` | CLI 全部代码 |
| `template/` | 安装到目标项目的文件。**这是产品本身**，改它就是改所有项目的协议 |
| `template/tasks-markdown/` | 仅 markdown 任务模式下复制的文件 |
| `template/optional/` | 需要参数才安装的文件（如 GEMINI.md） |
| `test/run.mjs` | 端到端测试 |
| `docs/` | 框架自身文档（架构、工作流、工具评估、路线图） |
| `docs/ai/` | 维护本框架时的协作记录（由 ai-kit 安装到自身） |

### 编码约定

- 不要把 `docs/ai/`（本仓库自己的协作记录）和 `template/docs/ai/`（产品模板）弄混。
- 修改 `template/` 或 CLI 行为时：同步更新 `test/run.mjs`、`CHANGELOG.md`，并按语义化版本修改 `package.json` 的 version。
- 改了 `template/` 中 kit 管理的内容后，运行 `node bin/ai-kit.mjs update .` 让本仓库自己也用上新版协议。
- 文件写入只能通过 `apply()` 的三类所有权规则（区块 / kit 管理 / 种子），不得覆盖项目自己的内容。
- 用户看到的输出和报错用中文；子进程一律 `spawnSync` 且 `shell: false`。
- 新增工具评估写进 `docs/tools.md`，并注明调研日期和来源。
