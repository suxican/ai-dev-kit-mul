# 更新日志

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
