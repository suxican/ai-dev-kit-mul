# 更新日志

## 0.2.0 — 2026-12-02

来自首个真实项目（Claude 执行 → Codex 审核）的试用反馈。

- `ai-kit doctor` 新增任务流程警告（不影响退出码）：任务在做/待审却没有 task 分支、一个提交混了多个任务 ID、task 分支领先主分支尚未合并、已合并的 task 分支残留（提示 `git branch -d`，不自动删）
- 执行剧本：不要直接在主分支做；已在主分支的任务写明提交号；一个提交只对应一个任务
- 审核剧本：任务在主分支时按提交审；审核记录写在 task 分支；补做执行者没做的验证；沙箱限制要写明；DONE 与合并的区别要写进 HANDOFF
- `ai-kit task new` 的提示语带上目录、分支和基准；workflow 文档说明指派任务要带目录和分支；执行/审核剧本：找不到任务或分支时先停下报告
- 交接剧本、任务模板：实现和审核分支不同时写明各在哪

## 0.1.0 — 2026-12-02

首个版本。

- 协作协议：AGENTS.md 区块（开工步骤、角色、任务状态、Git 规则、质量底线、决策记录、交接）
- 剧本：规划、执行、审核、交接
- 模板：HANDOFF、决策记录、项目背景、架构、任务总表与任务详情
- CLAUDE.md 通过 `@AGENTS.md` 导入；可选 GEMINI.md 转发给 AGENTS.md
- `ai-kit init`：安装到新项目或已有项目（合并已有 AGENTS.md / CLAUDE.md）
- `ai-kit update`：只替换 kit 管理的区块和剧本
- `ai-kit task new / list / remove`：按任务创建 git worktree
- `ai-kit doctor`：检查项目文件、Git 状态和已安装的 AI 工具
