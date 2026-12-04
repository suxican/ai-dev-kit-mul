# 架构与设计原则

## 原则

1. **仓库是唯一的共享记忆。** 不同步任何工具的聊天记录。聊天里产生的结论（规则、方案、进度、决定、交接）必须落到仓库文件里。
2. **一份规则，各工具适配。** `AGENTS.md` 是唯一的规则源，各工具的私有文件（CLAUDE.md、GEMINI.md）只做导入或转发。
3. **工具可插拔。** 协议不依赖任何一个工具。哪个工具额度用完、能力下降，换一个接着干，体系不变。
4. **程序负责约束，AI 负责思考和执行。** 状态流转、分支隔离、测试验证用确定的规则和命令，而不是靠某个 AI 的自觉。
5. **先用现成的，不重复造轮子。** 任务看板、规则同步、多工具并行等能力优先接入 GitHub 上的成熟项目（见 tools.md）。

## 分层

| 层 | 内容 | 本项目提供 | 可接入的现成工具 |
|---|---|---|---|
| L1 规则 | 所有工具都要遵守的约定 | AGENTS.md 协议区块、CLAUDE.md / GEMINI.md 适配 | rulesync（同步 MCP、命令、子代理配置） |
| L2 方案 | 做什么、怎么做 | 规划剧本、`docs/ai/plans/` | GitHub Spec Kit |
| L3 任务 | 进度、执行记录、审核意见 | TASKS.md + tasks/ 模板 | —（曾支持 Backlog.md，已移除，决策 0003） |
| L4 记忆 | 决定、背景、交接 | HANDOFF、decisions、context | Memorix（可选） |
| L5 隔离 | 并行开发不冲突 | `ai-kit task new`（git worktree） | Orca、Cezar 等 |
| L6 调度 | 自动把任务分给不同工具 | 暂不提供，见 roadmap | AWS CAO、Orkestra、codex-plugin-cc |

## 文件所有权

`ai-kit update` 能安全升级，靠的是把文件分成三类：

| 类型 | 文件 | update 时 |
|---|---|---|
| 区块 | AGENTS.md、CLAUDE.md、GEMINI.md | 只替换 `<!-- ai-kit:begin -->` 与 `<!-- ai-kit:end -->` 之间的内容 |
| kit 管理 | `docs/ai/playbooks/*` | 整个文件覆盖 |
| 种子 | HANDOFF、context、decisions 模板、TASKS 等 | 只在不存在时创建，之后归项目所有 |

项目自己的定制，写在区块之外或种子文件里，升级不会丢失。

## 任务状态机

```
TODO ──(规划者/用户确认)──> READY ──(执行者认领)──> IN_PROGRESS ──> REVIEW
                                                    │                 │
                                                    v                 ├──(审核通过)──> DONE
                                                 BLOCKED              └──(有 P0/P1)──> CHANGES_REQUESTED ──> IN_PROGRESS
```

- READY 只能由规划者或用户设置；DONE 只能由审核者或用户设置。
- 同一任务来回超过两轮仍未通过，标 BLOCKED 交给用户。
