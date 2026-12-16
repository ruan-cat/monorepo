---
"@ruan-cat/commitlint-config": patch
---

1. 修复启用 `skillScopes` 后，单包项目仅配置 pnpm 构建审批或依赖覆盖时无法查询范围、选择交互候选或校验提交的问题。无需再补写 `packages: []`。
