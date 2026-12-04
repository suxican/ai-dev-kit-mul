# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Claude Code / Sonnet 5.5
- **当前分支**：task/T008

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T008 | 移除 Backlog.md 任务模式，只保留 markdown（v0.2.7） | REVIEW | Claude Code | task/T008（当前目录，`--no-worktree`） |

## 下一步

1. 审核 T008（建议 Codex）：`读 AGENTS.md，按审核剧本审核任务 T008（分支 task/T008，基准 735729b）`。通过后用户确认再合并到 main、推送、删分支。
2. 审核通过后，原 T007 留的两个 Backlog 小待办（编号回退、doctor 区分读取失败）随 Backlog 模式一起作废，不用做。
3. 其余工作按 `docs/roadmap.md` 的触发条件决定是否做 v0.3。shoot_analysis_can 的任务由该项目的会话处理。

## 风险与未解决问题

- T008 在 Windows 上 `npm test` 15 项通过。没有重跑 `test/windows-smoke.ps1`。真实的 backlog 老项目迁移没有演练（已知项目都是 markdown）。
- macOS、Linux 不实测（决策 0002）。

## 需要用户决定

- T008 审核后的合并和推送。
