# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-03
- **更新者**（工具）：Codex
- **当前分支**：task/T005

## 进行中的任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T005 | task new 自动编号（v0.2.2） | CHANGES_REQUESTED | Claude Code | task/T005 |

## 下一步

1. Claude Code 在 `task/T005` 按 `docs/ai/tasks/T005.md` 的审核意见修复编号重用和前缀误选，补回归后交 Codex 复审（基准 `40b18b10d24f`）。实现和审核记录均在 `task/T005`。
2. `shoot_analysis_can` 的隔离克隆已验证 v0.2.2 的常规自动编号。真实工作目录的升级等 T005 复审后安排。
3. shoot_analysis_can 的 T003 正由 Codex 在 worktree 里执行；之后用 Claude Code 审核，验证 worktree 流程完整走通。
4. v0.2 剩余：T001 Windows 实测（`npm link`、worktree）、T002 Backlog.md 联调；规划者确认 T003 对 T001 的依赖记录。

## 风险与未解决问题

- Windows 上 12 项测试通过，隔离克隆中两种创建模式均成功。额外复测确认 `--base`、引用歧义、文件名识别、重复计票和大整数边界会导致分配错误，见 T005 审核记录。
- 实际安装后的 `npm link` 使用仍属 T001。T003 总表与详情的依赖记录不一致，需规划者确认 T001 是否阻塞 T003。
- Backlog.md 模式未与真实的 `backlog init` 联调。

## 需要用户决定

- T005 复审通过后，由用户决定是否合并 `task/T005` 到 `main`。
- docs/roadmap.md 末尾的三个待决定问题。
