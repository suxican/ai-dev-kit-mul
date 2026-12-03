# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-02
- **更新者**（工具/模型）：Claude（claude.ai）
- **当前分支**：main

## 进行中的任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| — | v0.1 已完成（尚未提交） | DONE | Claude | main |

## 下一步

1. 用户首次提交：`git add -A && git commit -m "feat: ai-dev-kit v0.1.0"`。
2. 用户在本机运行 `npm link`，然后 `ai-kit doctor` 确认 Windows 下工作正常。
3. 选一个真实项目运行 `ai-kit init`，走一遍 规划 → 执行 → 审核 → 交接，把遇到的问题记到 docs/ai/TASKS.md。

## 风险与未解决问题

- CLI 只在 Linux 上测试过，Windows 尚未实测（路径、`where` 命令、中文输出编码）。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- docs/roadmap.md 末尾的三个待决定问题。
