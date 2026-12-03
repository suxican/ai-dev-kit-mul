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

<!-- 一两句话：这个项目是什么、给谁用、当前阶段 -->

### 技术栈

<!-- 语言、框架、数据库、部署方式 -->

### 常用命令

| 用途 | 命令 |
|---|---|
| 安装依赖 | |
| 本地运行 | |
| 测试 | |
| Lint / 格式化 | |
| 构建 | |

### 目录结构

<!-- 关键目录各自放什么 -->

### 编码约定

<!-- 命名、错误处理、日志、注释语言等 -->
