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

1. 让 Codex 复审 T001（目录 D:\codespace\ai-dev-kit-mul，分支 task/T001，基准 c3919a9）。第二轮返修处理见 `docs/ai/tasks/T001.md` 的「第二轮返修记录」，只改了 `test/windows-smoke.ps1` 和记录。若仍有 P0/P1，建议把冒烟脚本降级为“仅供手动运行的参考脚本”并记为已知限制，而不是继续加固。通过后由用户决定合并和推送。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. v0.2 剩余：T002 Backlog.md 联调。

## 风险与未解决问题

- T001 本轮 `npm test` 15 项通过，PowerShell 5.1 和 7.6.9 正常冒烟均为 25/25。注入版本检查失败得到退出码 1，自定义目录移除通过。已在独立测试目录复现两个阻塞：目录创建冲突会误删已有文件，`TEMP` 位于 Git 仓库内会产生意外提交。macOS、Linux 未验证。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- T001 复审通过后，由用户决定是否合并和推送。
- 是否长期保留两种任务模式，待 T002 联调后再决定，见 `docs/roadmap.md`。
