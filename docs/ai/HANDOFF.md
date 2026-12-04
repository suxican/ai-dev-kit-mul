# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Codex / GPT-6
- **当前分支**：task/T006

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T006 | 规划剧本和 workflow 补充「一句话创建任务」（v0.2.3） | CHANGES_REQUESTED | Claude Code | task/T006 |

## 下一步

1. 让 Claude Code 在 `task/T006` 阅读 `docs/ai/tasks/T006.md` 的复审记录，修正可复制提示词的 Backlog.md 编号顺序，并写明确认后如何让任务 worktree 读到 READY。返修后重跑 `npm test` 和 `git diff --check`，转回 REVIEW 并交 Codex 复审。当前实现包含返修提交 `4113ae1`，审核记录同在 `task/T006`，基准 `6fbcd62`。
2. shoot_analysis_can 已升级到 v0.2.2 并走完 T004；它的 T003（Codex 执行）仍是 READY，worktree `shoot_analysis_can-T003` 还在；T002 仍是 REVIEW。
3. v0.2 剩余：T001 Windows 实测、T002 Backlog.md 联调。

## 风险与未解决问题

- T006 返修后 Windows 上 `npm test` 14 项通过。独立复验确认，模拟的 Backlog.md 卡片在主目录提交为 READY 后，已建的任务 worktree 中仍是 TODO。真实 CLI 联调仍属 T002。macOS、Linux 未验证。
- 实际安装后的 `npm link` 使用仍属 T001。T003 总表与详情的依赖记录不一致，需规划者确认 T001 是否阻塞 T003。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- T006 复审通过后是否合并到 `main`，以及合并后是否推送。
- docs/roadmap.md 末尾的三个待决定问题。
