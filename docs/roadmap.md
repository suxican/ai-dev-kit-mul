# 路线图

两套编号的关系：**V1–V5** 是最初规划（来自建项目前的方案讨论，设计原则见 `docs/architecture.md`）的阶段，**v0.x** 是本仓库的发布版本。下表把它们对应起来。

| 规划阶段 | 内容 | 对应版本 | 状态 / 证据 |
|---|---|---|---|
| **V1** 共享规则 + 任务交接 | AGENTS.md、CLAUDE.md、四个剧本、HANDOFF / 决策 / 任务模板；`ai-kit init / update / task / doctor` | v0.1 | ✅ 已完成 |
| V1 的真实验证 | 在真实项目试用并修订剧本 | v0.2 | ✅ 已在 shoot_analysis_can 试用：Claude 执行、Codex 只靠仓库文件接手并审核；据此修订剧本、`doctor` 增加流程警告（T003，已合并） |
| V1 / V2 的收尾 | Windows 实测（`npm link`、worktree）；Backlog.md 模式与真实 `backlog init` 联调；用新流程跑完整一个任务（task 分支 → worktree → 审核 → 合并 → 清理） | v0.2（剩余） | 完整任务流程已在 shoot_analysis_can 跑通（T004 走完 worktree → 审核 → 合并 → 清理；T005 用 v0.2.3 的一句话创建任务）。T001 Windows 实测（含 `npm link`）和 T002 Backlog 联调均已完成。macOS、Linux 不实测（决策 0002） |
| **V2** 规划规范化 + worktree 隔离 | worktree 隔离已在 v0.1 的 `ai-kit task` 中；再加 rulesync（MCP、命令同步）、Spec Kit 与规划剧本的衔接 | v0.3 | 计划，见下方触发条件 |
| **V3** 工具间互相调用 | codex-plugin-cc 接入说明；评估 multicli | v0.4 | 暂缓，见触发条件 |
| **V4** 多工具并行管理 | 在 Orca、CAO、Orkestra 中选一个，写接入指南 | v0.5 | 按需，见触发条件 |
| **V5** 自建调度平台（FastAPI + Vue） | — | — | ❌ 不做，用现成工具代替（决策记录 0001） |

## 各阶段的触发条件

试用的结论是：手动切换工具已经够用，所以 V2 以后的内容不提前做，出现下面的情况再启动。

- **V2 · rulesync**：需要在多个工具之间同步 MCP 配置、自定义命令或子代理，且手工维护已出现不一致。
- **V2 · Spec Kit**：出现大功能，规划剧本产出的任务描述不够用，需要完整的 spec / plan / tasks。
- **V3 · codex-plugin-cc**：手动「打开另一个工具再指派」的成本明显变高，例如同一任务要在两个工具之间来回多次。试用中 Codex 只靠 AGENTS.md 就完成了审核，目前没有这个需求。
- **V4 · Orca / CAO / Orkestra**：需要同时运行两个以上任务，或需要在一个界面里看到所有任务和工具的状态。试用中任务是串行的。
- **V5**：不做。

## 待决定的问题

2026-12-04 复盘（依据：shoot_analysis_can 里 T001–T005 和本仓库 T003–T006 的真实流程；Claude Code、Codex、Antigravity 三个工具都只靠仓库文件接手过）。

| 问题 | 结论 | 依据 | 什么时候重新讨论 |
|---|---|---|---|
| Backlog.md 和 markdown 两种任务模式，长期只保留一种是否更简单？ | **未决，T002 联调已完成，可以决定了**。联调结论：Backlog 模式能用，但仍有不少剧本例外（编号先于 `ai-kit task new`、要手改 statuses、`auto_commit` 默认关）。没有明显收益则倾向只保留 markdown。在做决定前不再给 Backlog 模式加功能。 | 全部真实任务都走 markdown 模式并跑通。Backlog 模式至今只有模拟验证，而且它让剧本多了不少例外：卡片编号要先于 `ai-kit task new`（Backlog 有自己的编号器和前缀，可能和 ai-kit 对不上），READY 要在任务目录里改。 | 现在（T002 已完成） |
| 是否需要 `ai-kit handoff` 命令，自动从 git log 生成交接草稿？ | **不做**。 | 多次换工具接手（Claude → Codex → Antigravity）交接都靠人工写的 HANDOFF 完成，没有出现接手者读不懂的情况；复审里的问题都在代码和流程上，不在交接。 | 出现接手者因 HANDOFF 缺失或过期而做错事，且不止一次 |
| 剧本是否做成各工具的 Skill（`.claude/skills/`、`.agents/skills/`），还是保持纯文档？ | **保持纯文档**。 | Codex 和 Antigravity 只靠 AGENTS.md 就按剧本工作；剧本只有一份，改一处所有工具生效。 | 出现某个工具读不到 AGENTS.md，或剧本因为太长被工具忽略 |

另有一个观察点（还不是问题）：任务记录在 worktree 模式下登记在任务分支上，合并前主分支的任务总表看不到它，新会话只读主分支会漏掉进行中的任务。目前靠 HANDOFF 提示；如果真的漏过，再考虑让 `ai-kit doctor` 列出带任务记录的未合并分支。
