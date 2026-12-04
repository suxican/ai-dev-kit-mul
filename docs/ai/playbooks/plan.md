# 剧本：规划

> 由 ai-dev-kit 管理，`ai-kit update` 会覆盖本文件。项目定制请写在 AGENTS.md 的「项目信息」中。

目标：把一个需求变成**别的 AI 不用再问你**就能执行的任务。本阶段只写文档，不改业务代码。

## 步骤

1. **理解需求**：读相关 `docs/ai/context/`、`docs/ai/decisions/` 和涉及的代码。需求不清楚的地方，列出问题问用户，不要自己猜。
2. **写方案**（小需求可省略，直接拆任务）：
   - 放在 `docs/ai/plans/<需求名>.md`（或用 Spec Kit 时的 `specs/` 目录）。
   - 包含：目标与范围（含明确不做什么）、方案、数据/接口变更、影响的现有功能、风险、备选方案及放弃原因。
3. **拆任务**：每个任务满足：
   - 一个会话内能完成（大约改动 1–10 个文件）。
   - 写明：目标、允许修改的范围（目录/文件）、前置依赖、实现要点、**可验证的验收标准**、需要跑的测试命令。
   - 有依赖关系的任务要标明顺序；能并行的任务不要改同一批文件。
   - 可注明「建议执行工具」，例如 UI 任务给 Antigravity / Cursor，批量实现给 Codex。
4. **记录决定**：方案中的关键取舍写成 `docs/ai/decisions/NNNN-*.md`。
5. **等待确认**：把任务设为 TODO，请用户确认；用户确认后再设为 READY。
6. **交接**：按 `handoff.md` 更新 HANDOFF 并提交（提交信息用 `docs(plan): ...`）。

## 用户只用一句话要求「创建一个任务」时

用户不会写 ID，也不要问用户要 ID。Markdown 任务模式（默认）由工具自动分配：

1. 在项目根目录运行 `ai-kit task new`，输出里的「任务 ID：T006（自动分配）」就是编号，不要自己数。
   - **默认（worktree）**：命令会建分支和目录 `../<项目名>-<ID>`，原目录仍停在原分支。**进入输出里的任务目录**，用 `git branch --show-current` 核对分支是 `task/<ID>`，后面的登记和提交都在这个目录里做；在原目录登记，任务 worktree 里读不到记录，执行者会在读任务记录时卡住。
   - **`--no-worktree`**（不想复制目录时用 `ai-kit task new --no-worktree`）：当前目录直接切到新分支。已跟踪文件相对 HEAD 有未提交改动时（`git add` 过的也算）它会拒绝切换，也不会建分支：先提交，或 `git stash push`（任务做完用 `git stash pop` 取回），或者改用默认的 worktree 模式。未跟踪的新文件不受影响。
2. 在任务目录里，于 `docs/ai/TASKS.md` 登记这个 ID（状态 TODO），新建 `docs/ai/tasks/<ID>.md`（模板 `T000-template.md`），写目标、允许修改的范围、可验证的验收标准，并按 `handoff.md` 提交到 `task/<ID>` 分支。
3. **明确告诉用户**：任务 ID、分支、目录。
4. 等用户确认后设为 READY，再交给执行的工具。**READY 要在任务目录里改并提交到 `task/<ID>`**（Markdown 模式改 `TASKS.md` 和详情，Backlog.md 模式改任务卡状态）：任务目录读的是自己工作区里的文件，只在主目录改状态，任务目录里仍是 TODO。给执行者的提示词：
   「读 AGENTS.md，按执行剧本做任务 <ID>（目录 <任务目录>，分支 task/<ID>）」。

用 Backlog.md 的项目（`backlog/` 目录存在）：**不要先用 ai-kit 取号**，Backlog.md 有自己的编号器和前缀配置，两边可能不一致。顺序是：先用 backlog 工具创建任务卡，记下它的 ID（如 `task-7`、`OPS-7`），并提交这张卡；再运行 `ai-kit task new <这个ID>`（需要时加 `--no-worktree`）。新分支从当前提交切出，所以会带着这张卡，任务目录里能读到。（卡片 ID 大小写不影响：`backlog task view task-7` 和 `TASK-7` 等价。）

本版本的 ai-kit 只支持 Backlog.md 的默认布局：`backlog/` 目录 + `backlog/config.yml`。`.backlog`、自定义目录、`--config-location root`（`backlog.config.yml`）都不识别，`backlog init` 时不要改这些选项。doctor 会分情况提示：只有 `.backlog/` 没有 `backlog/` 时报错；有 `backlog/` 但没有 `backlog/config.yml` 时警告（配置在根目录的 `backlog.config.yml` 会点明；注意 `--config-location root` 仍会建出空的 `backlog/` 目录），此时不检查状态，自动编号也退回 `task-1`。

Backlog.md 项目的两项前置设置（`ai-kit doctor` 会检查：statuses 单行或多行写法都认，并检查 `default_status`）：
1. `backlog init` 之后，把 `backlog/config.yml` 的 `statuses` 改成 `["TODO", "READY", "IN_PROGRESS", "REVIEW", "CHANGES_REQUESTED", "BLOCKED", "DONE"]`，`default_status` 设为 `"TODO"`。Backlog.md 默认只有 To Do / In Progress / Done，`backlog task edit -s READY` 会被拒绝；这项只能改文件，`backlog config set` 不支持。
2. 推荐 `backlog init --defaults --integration-mode none`。选 agents / claude 会在 AGENTS.md、CLAUDE.md 末尾各追加一大段 Backlog 指令（`ai-kit update` 会保留），而 CLAUDE.md 已经导入 AGENTS.md，Claude 会读到两遍。

## 好的验收标准示例

- ✅ `GET /api/users?page=2&size=20` 返回第 21–40 条，`total` 字段正确；`npm test -- users` 全部通过
- ❌ 「用户列表功能正常」
