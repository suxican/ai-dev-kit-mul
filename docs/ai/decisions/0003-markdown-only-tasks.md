# 0003. 只保留 markdown 任务模式，移除 Backlog.md 模式

- **日期**：2026-12-04
- **状态**：已采纳
- **提出者**（工具/模型或人）：用户，由 Claude Code / Sonnet 5.5 记录

## 背景

ai-kit 同时支持 markdown（`docs/ai/TASKS.md` + `tasks/<ID>.md`）和 Backlog.md 两种任务记录。T001–T008 之前的全部真实任务都走 markdown 模式。T002 与真实 Backlog.md 1.57.4 联调后确认能用，但剧本多了不少例外：编号要先于 `ai-kit task new`，READY 要在任务目录里改，要手改 statuses，`auto_commit` 默认关，只认默认布局，doctor 要解析 `config.yml`。

## 决定

只保留 markdown 模式。删除 CLI 中的 backlog 分支（init / update / doctor / 自动编号）、模板和剧本里的 Backlog 说明、相关测试。

## 备选方案

- 继续维护两种模式：没有真实使用，每次改任务相关代码都要多测一套，剧本更长。
- 保留 Backlog 的只读识别：没人用，仍要维护解析代码，不值得。

## 影响

- `.ai-kit.json` 里 `tasks: "backlog"` 的老项目，`update` 和 `doctor` 会报错。迁移办法：把任务卡整理进 `docs/ai/TASKS.md` 和 `docs/ai/tasks/`，再把配置改成 `"tasks": "markdown"`。
- 以后想重新支持看板类工具，要另开任务评估（`docs/tools.md` 保留 Backlog.md 的评估记录）。
- 决策 0001（不自建调度平台）不受影响。
