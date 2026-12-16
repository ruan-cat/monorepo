## 1. 试点

- [x] [修改] `packages/skill-check/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/domains/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明

## 2. 自有包声明

- [x] [修改] `configs-package/commitlint-config/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `configs-package/taze-config/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `demos/gh.zou-hong-run.dobang/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `demos/jtly-generators/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `fork/vitepress-demo-plugin/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `learn-create-compoents-lib/components/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `learn-create-compoents-lib/resolver/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `learn-create-compoents-lib/test-app/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/cf-build-notifier/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/claude-notifier/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/dsh-tool-set-session-title/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/generate-code-workspace/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/release-toolkit/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/skill-router-mcp/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/utils/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/vercel-deploy-tool/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/vitepress-preset-config/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `packages/vuepress-preset-config/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `tests/monorepo-1/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `tests/monorepo-4/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明
- [x] [修改] `vite-plugins/vite-plugin-ts-alias/package.json` - 将 engines.node 下限设为 >=24.24.0，解析 JSON 核对声明

## 3. 环境与使用说明

- [x] [修改] `.nvmrc` - 固定开发版本 24.24.0
- [x] [修改] `.github/actions/setup-monorepo/action.yml` - 更新 node-version 默认值并保留参数透传
- [x] [修改] `.github/workflows/ai-plugins-skill-registry-check.yml` - 核对三处 Node 配置均固定为 24.24.0
- [x] [修改] `.github/workflows/ci.yaml` - 向复用工作流传递 24.24.0
- [x] [修改] `.github/workflows/skill-router-mcp.yml` - 将可复用工作流的默认 Node 设为 24.24.0
- [x] [修改] `AGENTS.md` - 说明 Node 最低版本，保留 pnpm 版本来源
- [x] [修改] `README.md` - 同步开发要求 >=24.24.0
- [x] [修改] `packages/skill-check/README.md` - 同步私有检查包运行下限
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/release-contract.md` - 将发布 Node 版本对齐根包最低要求
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/full-skill-release-workflow.md` - 固定预检示例的运行版本为 24.24.0

以上勾选只表示本仓文件读回一致。跨仓归一、两份远端检出和实际进程验证按 design.md 单独验收，缺少证据时不归档。
