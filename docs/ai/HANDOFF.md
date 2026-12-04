# HANDOFF — 当前状态

> 每次会话结束时**覆盖写**本文件，只保留最新状态。历史看 git log 和任务记录。

- **更新时间**：2026-12-04
- **更新者**（工具/模型）：Codex / GPT-6
- **当前分支**：task/T002

## 当前任务

| ID | 标题 | 状态 | 执行者 | 分支/worktree |
|---|---|---|---|---|
| T002 | Backlog.md 联调（v0.2.5） | CHANGES_REQUESTED | Claude Code | task/T002 |

## 下一步

1. 让 Claude Code 在 `task/T002` 读取 `docs/ai/tasks/T002.md` 的审核记录，返修迁移或修改补零后的自动编号，以及 doctor 对多行 statuses 和 default_status 的漏检，补回归后交 Codex 复审。审核基准为 `57c33ea`，本轮审到 `430d845`。
2. shoot_analysis_can：T003（Antigravity 修订后在第二轮复审）、T005（Antigravity 执行中）由那边的会话处理。
3. T001 已合并到 `main`。T002 复审通过且用户决定合并后，按 `docs/roadmap.md` 判断是否做 v0.3。

## 风险与未解决问题

- T001 本轮 `npm test` 15 项通过，PowerShell 5.1 和 7.6.9 正常冒烟均为 25/25。两种 PowerShell 下，目录冲突均返回 1 并保留已有文件，`TEMP` 位于外层仓库时均在 Git 写入前退出。macOS、Linux 未验证。
- T002 审核实跑 `npm test`，16 项通过。真实 Backlog.md 1.57.4 验证了 `ops-002`、单行默认状态警告、四种建分支方式和分支内 READY；另复现两项 P1。已补查自定义目录、根配置、子任务、MCP 握手、看板导出和本地远端分支读取。Web 界面、macOS 和 Linux 未验证。

## 需要用户决定

- T002 复审通过后，是否将 `task/T002` 合并到 `main`，以及是否推送。
- 是否长期保留两种任务模式，待 T002 联调后再决定，见 `docs/roadmap.md`。
