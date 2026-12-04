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

1. Claude Code 在 `task/T001` 按 `docs/ai/tasks/T001.md` 的第二轮审核记录返修 `test/windows-smoke.ps1`：临时目录创建失败时立即停止，且只清理本次创建的目录；执行任何 Git 写入前确认测试项目是独立仓库。补测目录创建冲突、`TEMP` 位于既有仓库内两种情况，再交 Codex 复审。实现 `b3f36ec`、返修 `a55b4c4` 和两轮审核记录都在 `task/T001`，基准为 `c3919a9`。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. v0.2 剩余：T002 Backlog.md 联调。

## 风险与未解决问题

- T001 本轮 `npm test` 15 项通过，PowerShell 5.1 和 7.6.9 正常冒烟均为 25/25。注入版本检查失败得到退出码 1，自定义目录移除通过。已在独立测试目录复现两个阻塞：目录创建冲突会误删已有文件，`TEMP` 位于 Git 仓库内会产生意外提交。macOS、Linux 未验证。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- T001 复审通过后，由用户决定是否合并和推送。
- 是否长期保留两种任务模式，待 T002 联调后再决定，见 `docs/roadmap.md`。
