# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-02
- **更新者**（工具/模型）：Claude Code / Sonnet 5.5
- **当前分支**：task/T003

## 进行中的任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T003 | 根据 shoot_analysis_can 试用修订剧本、doctor 增加流程警告（v0.2.0） | REVIEW | Claude Code | task/T003 |

## 下一步

1. 在 `D:codespaceai-dev-kit-mul`（不是别的项目）里让 Codex 审核 T003（目录 D:codespaceai-dev-kit-mul，分支 task/T003，基准 main），审核通过前不合并；审核 T003（`git diff main...task/T003`），通过后由用户决定是否合并到 main。
2. 让 Codex 在 shoot_analysis_can 里 `ai-kit update` 到 v0.2.0 并跑 `ai-kit doctor`，确认警告对真实项目有用。
3. T001（Windows 实测）：本次 `npm test` 已在 Windows 通过，仍需实测 `npm link` 与 task worktree。

## 风险与未解决问题

- CLI 只在 Linux 上测试过，Windows 尚未实测（路径、`where` 命令、中文输出编码）。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- docs/roadmap.md 末尾的三个待决定问题。
