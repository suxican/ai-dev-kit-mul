# 可接入的现成工具评估

> 调研日期：2026-12-02。star 数、支持的工具会变化，接入前请到各仓库确认最新情况。
> 结论：先用「推荐」级别的工具；其他的等 V1 跑顺后按需试用。

## 推荐（与本框架直接配合）

| 工具 | 解决什么 | 为什么选 | 接入方式 |
|---|---|---|---|
| [AGENTS.md](https://agents.md) 标准 | 统一规则文件 | 已捐给 Linux 基金会，Codex、Cursor、Copilot 等原生支持；Antigravity 2026 年 3 月起支持；Claude Code 通过 CLAUDE.md 导入 | 本框架已内置 |
| [Backlog.md](https://github.com/MrLesk/Backlog.md) | 任务看板 | MIT，约 3.7k star；任务是仓库里的 Markdown 文件，自带 MCP、终端和网页看板 | `npm i -g backlog.md` → `backlog init` → `ai-kit update --tasks backlog` |
| [GitHub Spec Kit](https://github.com/github/spec-kit) | 规范化的需求 → 方案 → 任务 | GitHub 官方；集成列表含 Claude Code、Cursor、Antigravity | `uvx --from git+https://github.com/github/spec-kit.git specify init --here --ai claude` |
| [rulesync](https://github.com/dyoshikawa/rulesync) | 同步 MCP、命令、子代理等配置 | 一份配置生成多种工具格式 | `npx rulesync init`，只用它管 AGENTS.md 以外的配置，避免和 ai-kit 抢 AGENTS.md |
| [openai/codex-plugin-cc](https://github.com/openai/codex-plugin-cc) | 在 Claude Code 里调用 Codex | OpenAI 官方插件（2026-03-30 发布） | Claude Code 中 `/plugin marketplace add openai/codex-plugin-cc` |

## 可选：工作方法

| 工具 | 说明 | 注意 |
|---|---|---|
| [obra/superpowers](https://github.com/obra/superpowers) | TDD、调试、评审等技能库，支持 Claude Code、Codex、Cursor、Antigravity 等 | 它的头脑风暴 / 写计划和本框架的规划剧本、Spec Kit 重叠，选一个当规划层 |

## 可选：共享记忆

| 工具 | 说明 | 注意 |
|---|---|---|
| [Memorix](https://github.com/AVIDS2/memorix) | 本地优先的 MCP 记忆层，按 Git 项目共享；支持 Antigravity、Claude Code、Cursor 等；Apache-2.0 | 官方列表未提 Claude Desktop；记忆在 SQLite 里，不如 Markdown 透明。HANDOFF + decisions 不够用时再加 |

## 可选：多工具并行与调度（V4）

| 工具 | 说明 | 成熟度 |
|---|---|---|
| [Orca](https://github.com/stablyai/orca) | 桌面应用，让 Claude Code、Codex、Antigravity 等在各自 worktree 并排运行，支持 Windows | 约 4.2k star，最成熟 |
| [AWS CLI Agent Orchestrator](https://github.com/awslabs/cli-agent-orchestrator) | 主控代理把任务分给 Claude Code、Codex、Antigravity CLI、Cursor CLI 等 | AWS 官方维护 |
| [Cezar](https://github.com/open-mercato/cezar) | 用已登录的 CLI 和现有订阅并行跑任务，带工作流和实时面板，支持 Windows | v0.20，较新 |
| [Orkestra](https://github.com/andyyaro/orkestra) | Claude Code 当主控，Codex、Antigravity 执行，确定性内核负责约束 | 较新，与本框架的工具组合最匹配 |
| [Ordewell](https://github.com/ordewell/ordewell) | 一个目标 → 任务计划 → 每个任务分配不同工具并行执行 | 约 109 star，Apache-2.0；规划工具支持 Claude Code、Codex、OpenCode |
| [MCO](https://github.com/mco-org/mco) | 同一问题派给多个 CLI 并行，比较结果 | 约 112 star；适配 Gemini CLI，未见 Antigravity |
| [multicli](https://github.com/osanoai/multicli) | MCP 服务器，让 Claude、Gemini、Codex 互相当工具调用 | 小项目 |

## 来源说明

上表综合了两份调研：Claude 的检索，以及一份 ChatGPT 的「协作开发方案」分析。ChatGPT 推荐的 5 个项目中，Orkestra、MCO、Ordewell、Cezar 已确认存在；「Multiagents」未找到同名项目，以 multicli 代替。
ChatGPT 建议自行开发的调度中心（FastAPI + Vue + SQLite），本框架决定不做，改用上面的现成工具（见 roadmap）。
