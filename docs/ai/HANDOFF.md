# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Claude Code / Sonnet 5.5
- **当前分支**：task/T001

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T001 | Windows 实测 ai-kit 全部命令（v0.2.4） | REVIEW | Claude Code | task/T001 |

## 下一步

1. 让 Codex 审核 T001（目录 D:\codespace\ai-dev-kit-mul，分支 task/T001，基准 c3919a9）。重点：`docs/ai/tasks/T001.md` 的执行记录、`bin/ai-kit.mjs` 末尾的命令分发（未知命令退出码 2）、`test/windows-smoke.ps1`。通过后由用户决定合并和推送。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. v0.2 剩余：T002 Backlog.md 联调。

## 风险与未解决问题

- T006 复审在 Windows 上实跑 `npm test`，14 项通过。模拟 Backlog.md 卡片在任务所在目录提交为 READY 后，默认 worktree 和 `--no-worktree` 均可读到该状态。macOS、Linux 未验证。
- T001 在 Windows（PowerShell 5.1、cmd.exe）实测通过；没有从零重装 `npm link`，没测 PowerShell 7、macOS、Linux。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- T006 是否合并到 `main`，以及合并后是否推送。
- docs/roadmap.md 末尾的三个待决定问题。
