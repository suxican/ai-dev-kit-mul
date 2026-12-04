# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Claude Code / Sonnet 5.5
- **当前分支**：main

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T008 | 移除 Backlog.md 任务模式，只保留 markdown（v0.2.7） | DONE，已合并到 main（本地，未推送） | Claude Code | task/T008（未删） |

## 下一步

1. T008 已合并到本地 `main`，用户直接批准，没有经过 Codex 审核。`main` 未推送，`task/T008` 分支未删。
2. 其余工作按 `docs/roadmap.md` 的触发条件决定是否做 v0.3。shoot_analysis_can 的任务由该项目的会话处理。

## 风险与未解决问题

- T008 没有独立审核。Windows 上 `npm test` 15 项通过；没有重跑 `test/windows-smoke.ps1`，也没演练旧 backlog 项目的迁移（已知项目都是 markdown）。
- macOS、Linux 不实测（决策 0002）。

## 需要用户决定

- 是否推送 `main`、删除 `task/T008`。
