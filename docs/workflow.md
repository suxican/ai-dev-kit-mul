# 工作流：哪个节点用哪个工具

## 节点分工（默认值，按实际效果和额度调整）

| 节点 | 首选 | 备选 | 产出 |
|---|---|---|---|
| 需求讨论、头脑风暴 | Claude Desktop | Claude Code | 结论交给 Claude Code 写入 `docs/ai/` |
| 方案设计、拆任务 | Claude Code（强模型） | Codex | 方案 + 任务（TODO） |
| 大型代码库分析、资料调研 | Antigravity | Claude Code | `docs/ai/context/` 更新 |
| UI / 前端页面 | Antigravity 或 Cursor | Codex | 代码 + 执行记录 |
| 后端、批量实现、重构 | Codex | Cursor | 代码 + 执行记录 |
| 单元测试 | Codex | Cursor | 测试 + 结果 |
| 代码审核 | 与执行者**不同**的工具 | — | 审核记录 |
| Bug 分析 | Claude Code | Codex | 根因写进任务记录 |
| 安全、架构审核 | Claude Code（强模型） | Codex | 审核记录 / ADR |

### 按复杂度选协作方式

| 模式 | 适合 | 流程 |
|---|---|---|
| A 单工具 | 小 bug、文案、配置 | 一个工具直接做，结束时写交接 |
| B 双工具 | 普通功能 | 工具 1 规划 → 工具 2 执行 → 工具 1 审核 |
| C 三工具 | 核心模块、安全敏感 | 规划 → 执行 → 第三个工具独立审核 |
| D 并行 | 互不依赖的多个任务 | 每个任务 `ai-kit task new`，不同工具在各自 worktree 里执行 |

不是所有需求都需要多个 AI。工具越多，额度消耗和意见分歧也越多。

## 常用提示词

各工具通用，开头都是「读 AGENTS.md」。

**指派任务要带上目录和分支。** 同时有多个项目、多个 worktree 时，只说「审核 task/T003」会让工具在错误的仓库里找不到分支（实际发生过：Codex 在另一个项目里打开，只看到别的分支）。task 分支默认只在本地，别的仓库和克隆看不到；工具必须在该分支所在的目录（主仓库或 `ai-kit task new` 建的 worktree）里打开。

**接手项目 / 新会话开场**
```
读 AGENTS.md 和 docs/ai/HANDOFF.md，告诉我当前状态和你建议的下一步，先不要改任何东西。
```

**规划**
```
读 AGENTS.md，按规划剧本处理这个需求：<需求描述>。
先问清楚不明确的地方，再写方案和任务，任务先设为 TODO 等我确认。
```

**一句话创建任务**（不用写 ID，工具自动分配并告诉你）
```
读 AGENTS.md，按规划剧本帮我创建一个任务：<任务内容>。
按剧本里的编号步骤取 ID（Markdown 模式用 ai-kit task new 自动分配；Backlog.md 项目先建任务卡，再用卡片的 ID），登记任务记录，并告诉我任务 ID、分支和目录。
```

创建后的任务是 TODO，你确认后再设为 READY。命令本身要在终端里运行；在对话里说这句话，是让 AI 替你运行并把 ID 告诉你。默认（worktree）模式下 AI 要进入新建的任务目录再登记；用 Backlog.md 时 AI 会先建任务卡拿到 ID，再用这个 ID 运行 `ai-kit task new <ID>`。详细步骤在规划剧本里。

**确认任务**
```
任务 T001–T004 确认，设为 READY。
```

**执行**
```
读 AGENTS.md，按执行剧本做任务 T001（目录 <路径>，分支 task/T001）。
```

**审核**
```
读 AGENTS.md，按审核剧本审核任务 T001（目录 <路径>，分支 task/T001，基准 main）。
```

**额度快用完 / 要换工具**
```
马上按交接剧本交接：更新任务记录和 HANDOFF，提交。
```

## 并行开发

```bash
ai-kit task new T002          # 创建 ../my-app-T002，分支 task/T002
ai-kit task new T003
# 用 Cursor 打开 ../my-app-T002，用 Codex 打开 ../my-app-T003，各自执行
ai-kit task list
# 审核通过后，在主目录合并（需要你确认）
git merge --no-ff task/T002
ai-kit task remove T002
```

**什么时候不用 worktree**：任务串行、同一时间只有一个工具在做，或者项目里有大量依赖和数据（worktree 只检出被 git 跟踪的文件，`node_modules`、`.venv`、`data/` 这类被忽略的目录不会跟过去，要重装或另外链接）。这时用 `ai-kit task new --no-worktree`（不写 ID 就自动编号，创建成功后会告诉你分配的 ID；也可以自己指定 `<ID>`）：只建 `task/<ID>` 分支并在当前目录切过去，工作区里已跟踪的文件必须先提交干净；做完提交后 `git switch` 回主分支。同一目录同一时间只能做一个任务。

注意：worktree 之间不会同步未提交的文件。任务记录和 HANDOFF 要提交后，其他工作区才看得到（合并或 `git checkout task/T002 -- docs/ai`）。
如果任务记录用 Backlog.md：任务卡的状态（包括确认后的 READY）要在任务所在的目录里改并提交到 `task/<ID>`，任务目录读的是自己工作区里的卡；只在主目录改，任务目录里仍是旧状态。合并回主分支时再统一。
