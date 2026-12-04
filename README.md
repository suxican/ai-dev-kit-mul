# ai-dev-kit

可插拔的多 AI 工具协同开发框架。

让 Claude Code、Claude Desktop、Codex、Cursor、Antigravity 等工具**轮流开发同一个项目，而不用每次重新解释项目**。

## 它解决什么问题

各个 AI 工具的聊天记录互不相通。换一个工具（或者额度用完换账号），新的 AI 对项目一无所知，只能重新理解。

ai-dev-kit 的做法是：**不同步聊天记录，而是把聊天中有价值的东西写进仓库**。所有工具一打开项目就会自动读取 `AGENTS.md`，按同一套协议找到当前状态、任务和交接说明，接着干活。

```
                 ┌──────────── 仓库 = 共享记忆 ────────────┐
 Claude Code ──┐ │ AGENTS.md         所有工具共用的规则      │
 Codex ────────┤ │ docs/ai/HANDOFF   当前状态与下一步        │
 Cursor ───────┼─│ 任务记录          计划、进度、审核意见     │
 Antigravity ──┤ │ docs/ai/decisions 做过的决定及原因        │
 Claude Desktop┘ │ git 分支/worktree 每个任务隔离            │
                 └─────────────────────────────────────────┘
```

## 快速开始

需要 Node.js 18+ 和 Git。

```bash
# 1. 获取并全局安装（本仓库所在目录）
cd ai-dev-kit
npm link            # 之后任何目录都能用 ai-kit 命令

# 2. 给新项目或已有项目装上协作协议
ai-kit init D:\Projects\my-app
cd D:\Projects\my-app

# 3. 体检
ai-kit doctor
```

然后：

1. 填写 `AGENTS.md` 下半部分的「项目信息」（技术栈、常用命令最重要），可以直接让 AI 帮你填。
2. 在任意 AI 工具里说：**「读 AGENTS.md，按规划剧本把 <需求> 拆成任务」**。
3. 换到另一个工具说：**「读 AGENTS.md，执行任务 T001」**。
4. 再换一个工具说：**「读 AGENTS.md，审核任务 T001」**。

每个工具结束前都会按协议更新 `docs/ai/HANDOFF.md` 并提交，下一个工具从那里接着做。

## 命令

| 命令 | 作用 |
|---|---|
| `ai-kit init [目录] [--tasks auto\|markdown\|backlog] [--gemini]` | 安装协作协议。已有 AGENTS.md / CLAUDE.md 会合并，不会覆盖 |
| `ai-kit update [目录]` | 升级到新版协议：只替换 kit 管理的区块和剧本，项目自己的内容不动 |
| `ai-kit task new [ID]` | ID 可省略，自动编号并在创建成功后告诉你；为任务创建独立 worktree（`../<项目>-<ID>`，分支 `task/<ID>`），多个工具可并行开发；加 `--no-worktree` 则只建分支并在当前目录切过去（串行、项目很大时用） |
| `ai-kit task list` / `task remove <ID>` | 查看 / 移除任务 worktree |
| `ai-kit doctor [目录]` | 检查项目文件、Git 状态、本机装了哪些 AI 工具 |

## 装进项目后的结构

```
my-app/
├── AGENTS.md              # 协作协议（kit 区块）+ 项目信息（你来维护）
├── CLAUDE.md              # 第一行 @AGENTS.md，Claude Code 通过它读到共享规则
├── GEMINI.md              # 可选（--gemini），转发给 AGENTS.md
├── .ai-kit.json           # 记录 kit 版本和配置
└── docs/ai/
    ├── HANDOFF.md         # 当前状态（每次会话结束时覆盖写）
    ├── playbooks/         # 规划 / 执行 / 审核 / 交接 剧本（kit 管理）
    ├── context/           # 项目背景、架构
    ├── decisions/         # 决策记录 ADR
    ├── plans/             # 需求方案
    ├── TASKS.md           # 任务总表（markdown 模式）
    └── tasks/             # 任务详情（markdown 模式）
```

用 Backlog.md 管任务时（`--tasks backlog`），任务存放在 `backlog/` 目录，不生成 TASKS.md。

## 各工具怎么读到规则

| 工具 | 读取方式 |
|---|---|
| Codex、Cursor | 原生读取 `AGENTS.md` |
| Antigravity | 原生读取 `AGENTS.md`；若存在 `GEMINI.md` 则优先读它，所以 kit 生成的 GEMINI.md 只做转发 |
| Claude Code | 有 `CLAUDE.md` 时不读 `AGENTS.md`，所以 CLAUDE.md 第一行用 `@AGENTS.md` 导入 |
| Claude Desktop | 本身不读仓库。用于讨论时，把结论交给 Claude Code 写入；或给它配置 filesystem MCP |

## 文档

- [docs/architecture.md](docs/architecture.md)：设计原则与分层
- [docs/workflow.md](docs/workflow.md)：各开发节点用什么工具、怎么交接、常用提示词
- [docs/tools.md](docs/tools.md)：GitHub 上可接入的现成工具评估
- [docs/roadmap.md](docs/roadmap.md)：路线图
- [CHANGELOG.md](CHANGELOG.md)

## 开发本项目

本项目自己也用 ai-dev-kit 协作开发，规则见 [AGENTS.md](AGENTS.md)。修改后运行 `npm test`。
