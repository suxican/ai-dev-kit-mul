# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Codex
- **当前分支**：task/T001

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T001 | Windows 实测 ai-kit 全部命令（v0.2.4） | CHANGES_REQUESTED | Claude Code | task/T001 |

## 下一步

1. Claude Code 在 `task/T001` 按 `docs/ai/tasks/T001.md` 的审核意见返修 `test/windows-smoke.ps1`：创建独立临时目录，检查失败时返回非零，自定义 worktree 用同一个 `--dir` 移除并断言清理完成。更新执行记录，重新提交审核。实现提交 `b3f36ec` 和审核记录都在 `task/T001`，审核基准为 `c3919a9`。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. v0.2 剩余：T002 Backlog.md 联调。

## 风险与未解决问题

- T001 的 Windows 复核中，`npm test` 15 项通过，PowerShell 5.1 和 7.6.9 冒烟输出各报告 23 项通过。沙箱外已用独立 npm prefix 新建全局链接，并在 PowerShell 5.1 和 cmd.exe 验证。冒烟脚本的固定目录删除、失败退出码、自定义目录清理仍待返修。macOS、Linux 未验证。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- T001 复审通过后，由用户决定是否合并和推送。
- 是否长期保留两种任务模式，待 T002 联调后再决定，见 `docs/roadmap.md`。
