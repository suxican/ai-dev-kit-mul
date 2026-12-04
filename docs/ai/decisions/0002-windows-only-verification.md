# 0002. 只在 Windows 上验收，不实测 macOS 和 Linux

- **日期**：2026-12-04
- **状态**：已采纳
- **提出者**（工具/模型或人）：用户，由 Claude Code / Sonnet 5.5 记录

## 背景

AGENTS.md 原先写“必须同时支持 Windows、macOS、Linux”。实际上用户只在 Windows 上使用，T001（Windows 实测）和 T002（Backlog 联调）都已在 Windows 上完成，macOS 和 Linux 从未实测，也没有环境可测。

## 决定

- Windows 是唯一的验收环境，`npm test` 和 `test/windows-smoke.ps1` 以 Windows 为准。
- macOS、Linux 不实测，不作为任务的验收项，审核者也不应因“未在 macOS/Linux 验证”打回任务。
- 代码仍尽量避免平台专有写法（`spawnSync` 且 `shell: false`、用 `path` 处理路径），但不承诺支持。
- 零依赖、Node ≥ 18 的约束不变。

## 备选方案

- 保留“必须支持三平台”：没有环境验证，只会让每个任务的风险栏反复写“未实测”，没有实际收益。

## 影响

- 以后有人要在 macOS 或 Linux 上使用，需要先重新评估并另开任务实测，再改回本决定。
- HANDOFF 和任务记录不再把“macOS、Linux 未实测”当作待办。
