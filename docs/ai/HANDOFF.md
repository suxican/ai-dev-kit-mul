# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Claude Code / Sonnet 5.5
- **当前分支**：task/T002

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T002 | Backlog.md 联调（v0.2.5） | REVIEW | Claude Code | task/T002 |

## 下一步

1. 让 Codex 审核 T002（目录 D:\codespace\ai-dev-kit-mul，分支 task/T002，基准 57c33ea）。重点：`docs/ai/tasks/T002.md` 的联调记录、`bin/ai-kit.mjs` 的 `idFromBacklogName` / `backlogSettings` / doctor 的 statuses 检查、新增的“Backlog.md 联调回归”测试。Codex 如能装 Backlog.md（`npm i -g backlog.md`）可自己复验。通过后由用户决定合并和推送。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. v0.2 的待办全部做完（T001、T002 合并后）。后续按 `docs/roadmap.md` 的触发条件决定是否做 v0.3。

## 风险与未解决问题

- T001 本轮 `npm test` 15 项通过，PowerShell 5.1 和 7.6.9 正常冒烟均为 25/25。两种 PowerShell 下，目录冲突均返回 1 并保留已有文件，`TEMP` 位于外层仓库时均在 Git 写入前退出。macOS、Linux 未验证。
- T002 已用真实 Backlog.md 1.57.4 联调（`D:\nodejs` 全局安装），只覆盖默认的 `backlog/` 目录；自定义 `--backlog-dir`、`.backlog`、`config-location root`、子任务编号、有远程时的 `check_active_branches` 行为没测，ai-kit 目前只认 `backlog/`。

## 需要用户决定

- 是否将 `task/T001` 合并到 `main`，以及合并后是否推送。
- 是否长期保留两种任务模式，待 T002 联调后再决定，见 `docs/roadmap.md`。
