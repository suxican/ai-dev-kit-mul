# 路线图

| 版本 | 内容 | 状态 |
|---|---|---|
| **v0.1** | AGENTS.md 协作协议、四个剧本、HANDOFF / 决策 / 任务模板；`ai-kit init / update / task / doctor` | ✅ 已完成 |
| v0.2 | 在 1–2 个真实项目上试用，根据问题修订剧本；Backlog.md 模式实测；补充 Windows 实测记录 | 下一步 |
| v0.3 | `ai-kit` 生成 rulesync 配置（MCP、命令）；Spec Kit 与规划剧本的衔接说明 | 计划 |
| v0.4 | 工具间互相调用：codex-plugin-cc 接入说明；评估 multicli / CAO | 计划 |
| v0.5 | 并行调度：在 Orca、CAO、Orkestra 中选一个，写接入指南 | 视需要 |
| — | 自建调度平台（FastAPI + Vue） | ❌ 不做，用现成工具代替 |

## 待决定的问题

- Backlog.md 和 markdown 两种任务模式，长期只保留一种是否更简单？
- 是否需要 `ai-kit handoff` 命令，自动从 git log 生成交接草稿？
- 剧本是否要做成各工具的 Skill（`.claude/skills/`、`.agents/skills/`），还是保持纯文档？
