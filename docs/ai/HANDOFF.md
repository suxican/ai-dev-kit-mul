# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-03
- **更新者**（工具/模型）：Codex
- **当前分支**：task/T004

## 进行中的任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T004 | task new 增加 --no-worktree（v0.2.1） | CHANGES_REQUESTED | Claude Code | task/T004 |

## 下一步

1. 让 Claude Code 在 `task/T004` 按 `docs/ai/tasks/T004.md` 的审核意见返修。先保护切换时可能冲突的被忽略文件，再修复选项校验并补回归测试。返修完成后交给 Codex 复审，合并由用户决定。
2. shoot_analysis_can 的 T003 正由 Codex 在 worktree 里执行；之后用 Claude Code 审核，验证 worktree 流程完整走通。
3. v0.2 剩余：T001 Windows 实测（`npm link`、worktree）、T002 Backlog.md 联调；规划者确认 T003 对 T001 的依赖记录。

## 风险与未解决问题

- T004 的分支切换可覆盖被 Git 忽略的本地文件。Windows 上 `npm test` 9 项通过，`shoot_analysis_can` 的隔离克隆也验证了正常切换，两者均未覆盖这一冲突场景。
- Windows 上已验证 `npm test` 8 项、临时 worktree 和隔离升级，实际安装后的 `npm link` 使用仍属 T001。T003 总表与详情的依赖记录不一致，需规划者确认 T001 是否阻塞 T003。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- docs/roadmap.md 末尾的三个待决定问题。
