# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Claude Code / Sonnet 5.5
- **当前分支**：main

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T002 | Backlog.md 联调（v0.2.5） | DONE，已合并到 main | Claude Code | task/T002（待删除） |

## 下一步

1. T002（v0.2.5）已合并到本地 `main`，尚未推送；`task/T002` 分支待用户授权后删除。v0.2 的计划任务（T001–T006）至此全部完成。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. v0.2.6 的小待办（Codex 复审留的两个 P2，不阻塞）：(a) doctor 解析 `statuses:` 后带行尾注释的多行列表（`statuses: # 注释`），现在会误报“读不出”；(b) 文档和提示区分“`backlog/config.yml` 缺失”和“`backlog/` 目录缺失”（`--config-location root` 仍会建空的 `backlog/`）。其余按 `docs/roadmap.md` 的触发条件决定是否做 v0.3。

## 风险与未解决问题

- T001 本轮 `npm test` 15 项通过，PowerShell 5.1 和 7.6.9 正常冒烟均为 25/25。两种 PowerShell 下，目录冲突均返回 1 并保留已有文件，`TEMP` 位于外层仓库时均在 Git 写入前退出。macOS、Linux 未验证。
- T002 复审实跑 `npm test`，17 项通过。用真实 Backlog.md 1.57.4 再验了迁移与补零编号、多行列表与默认值检查、四种建分支方式及分支内 READY。多行列表键后带注释时 doctor 会误报，根配置的告警路径在剧本中可以写得更精确，均已记为 P2。Web 界面、macOS 和 Linux 未验证。

## 需要用户决定

- 是否将 `task/T002` 合并到 `main`，以及是否推送。
- 是否长期保留两种任务模式，待 T002 联调后再决定，见 `docs/roadmap.md`。
