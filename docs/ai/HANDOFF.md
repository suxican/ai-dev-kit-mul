# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Claude Code / Sonnet 5.5
- **当前分支**：main

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T001 | Windows 实测 ai-kit 全部命令（v0.2.4） | DONE，已合并到 main（2872a60） | Claude Code | task/T001（待删除） |

## 下一步

1. T001（v0.2.4）已合并到本地 `main`，尚未推送；`task/T001` 分支待用户授权后删除。之后可在 shoot_analysis_can 升级到 v0.2.4（只有未知命令退出码变化，无剧本变化）。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. v0.2 剩余：T002 Backlog.md 与真实 `backlog init` 联调（需要安装 Backlog.md）。

## 风险与未解决问题

- T001 本轮 `npm test` 15 项通过，PowerShell 5.1 和 7.6.9 正常冒烟均为 25/25。两种 PowerShell 下，目录冲突均返回 1 并保留已有文件，`TEMP` 位于外层仓库时均在 Git 写入前退出。macOS、Linux 未验证。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- 是否将 `task/T001` 合并到 `main`，以及合并后是否推送。
- 是否长期保留两种任务模式，待 T002 联调后再决定，见 `docs/roadmap.md`。
