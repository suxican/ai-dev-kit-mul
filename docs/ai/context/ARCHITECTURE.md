# 技术架构

见 `docs/architecture.md`（设计原则、分层、文件所有权、任务状态机）。

CLI 结构（`bin/ai-kit.mjs`）：

- `apply(dir, cfg, mode)`：按三类所有权把 `template/` 写入目标项目，init 和 update 共用
- `mergeBlock()`：合并 `<!-- ai-kit:begin -->` 区块；已有文件无区块时插入而不覆盖
- `cmdTask()`：git worktree 封装
- `cmdDoctor()`：检查文件、Git、本机 CLI
