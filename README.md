# 阮喵喵的单仓

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/ruan-cat/monorepo)

阮喵喵把包、三套 AI 插件和五个 VitePress 文档站放在同一个 pnpm 仓库里。包在 `packages/`、`configs-package/` 和 `vite-plugins/`。插件在 `ai-plugins/`，没有写进 `pnpm-workspace.yaml`，不会跟着工作区一起安装。文档站和 skill-router 在 Cloudflare 上。私有根包声明 Node.js `>=24.24.0`，包管理器是 `pnpm@12.31.0`。开发环境另见下方工具链要求。

主要的包和其他包之间，谁依赖谁：

```mermaid
flowchart TB
  subgraph primary ["主要的包"]
    vercel["vercel-deploy"]
    domains["domains"]
    preset["vitepress 预设"]
    utilsPkg["utils"]
  end
  subgraph other ["其他包"]
    notifier["claude-notifier"]
    vuepress["vuepress 预设"]
    releasePkg["release-toolkit"]
    commitlintPkg["commitlint"]
  end
  vercel -->|运行| utilsPkg
  vercel -->|开发| preset
  domains -->|开发| preset
  domains -->|开发| vuepress
  notifier -->|开发| preset
  preset -->|运行| utilsPkg
  vuepress -->|运行| utilsPkg
  releasePkg -->|运行| commitlintPkg
  commitlintPkg -->|运行| utilsPkg
```

还有两个包只在运行时依赖 `utils`：

```mermaid
flowchart TB
  tazePkg["taze 配置"] -->|运行| utilsPkg["utils"]
  genPkg["工作区生成"] -->|运行| utilsPkg
```

`skill-router-mcp`、`cf-build-notifier`、`dsh-tool-set-session-title`、`vite-plugin-ts-alias` 的 `package.json` 里没有指向这批包的 `workspace:` 依赖。箭头指向被依赖的包。`运行` 来自 `dependencies`，`开发` 来自 `devDependencies`。

先 `pnpm install`，再 `pnpm build`。npm 包通过 Changesets 发布，正式版默认使用 `latest` 标签。维护约定在 [AGENTS.md](./AGENTS.md)。

## 5.0.0 开发工具链

5.0.0 是私有根包的版本。各发布包仍按自己的公开接口和版本号管理。

从干净检出开始，推荐使用本次验证的 Node.js 24.24.0 和 pnpm 12.31.0。根包、Vite+ 和 tsdown 的 Node.js 版本范围交集是 `^24.24.0 || >=26.0.0`，不包含 Node.js 25。

在仓库根目录依次运行：

```sh
pnpm install --frozen-lockfile
pnpm exec tsc -v
pnpm -r --include-workspace-root exec tsc -v
pnpm run build
pnpm run typecheck
pnpm exec vitest run --reporter=default
pnpm run build:docs
```

`pnpm test` 在端口 4000 启动 Vitest UI。只跑一次测试用 `pnpm exec vitest run`。

`pnpm run typecheck` 先由 Turbo 调度 `prepare:types`，再由 `vue-tsc` 按 [文档配置](./tsconfig.docs.json) 生成 Vue 声明。TypeScript 7.1.2 随后按 [tsconfig.check.json](./tsconfig.check.json) 检查根项目引用、Nitro 和 Nuxt。单跑 `tsc -p tsconfig.json` 不会遍历子项目。技能模板仍由各自的目标项目验证。

新增子包时，用包内配置覆盖业务源码，在 [根项目](./tsconfig.json) 登记检查入口。依赖框架生成物的项目按需登记到完整检查入口。[测试项目](./tsconfig.test.json) 从测试文件跟随导入，只检查类型，无需按包维护排除名单。构建配置由 [根工具项目](./tsconfig.base.json) 检查。

原来直接指定 `tsconfig.path.json` 的检查脚本请改用 `pnpm run typecheck`。单独生成文档声明用 `pnpm exec vue-tsc -p tsconfig.docs.json`，输出目录由 `.cache/types/test` 改为 `.cache/types/docs`。测试项目不再生成声明。

排查缓存问题时，可用 `pnpm run pretypecheck --force` 重跑准备任务。准备完成后，用 `pnpm exec tsc -b tsconfig.check.json --noEmit --force` 强制复核 TypeScript 项目图。

Windows 上若多个文档站同时写 Git 配置导致锁冲突，可用 `pnpm exec turbo run build:docs --concurrency=1` 串行复测。测试在高负载时超时，可用 `pnpm exec vitest run --reporter=default --maxWorkers=1` 重跑，保留原超时和断言。

本次升级分三步。先把仓内 TypeScript 脚本改为 `pnpm exec vpx <脚本路径>`，需要预加载时用 `node --import vite-plus/register`。再将 12 个包的构建命令改为 tsdown 0.23.12，入口、模块格式和分包策略见各包的 `tsdown.config.ts`。最后统一到 TypeScript 7.1.2，检查上面两条版本命令的输出。pnpm 仍管理依赖，Turbo 仍负责调度。

TypeScript 7 已改变编译器的 JavaScript 接口。旧版 Vue 工具、TypeDoc 和 Twoslash 所需的 5.9.3 通过 [工作区设置](./pnpm-workspace.yaml) 限定在相应依赖内。VitePress 预设的示例站单独向 Vue 编译器注册兼容版本。升级这些工具时，先复验组件声明、外部 props 和文档站，再删除对应例外。独立分发的模板保留自己的工具版本。

需要对照旧行为时，在独立检出使用升级前的 `a23ff0d4` 及其锁文件。若要回退已集成的改动，在修复分支按相反顺序还原编译器、构建和脚本批次，连同各自锁文件一起恢复，再执行冻结安装、构建和测试。

## 文档站

五个 VitePress 文档站：

- [utils.ruan-cat.com](https://utils.ruan-cat.com)
- [vitepress-preset.ruan-cat.com](https://vitepress-preset.ruan-cat.com)
- [ccntf.ruan-cat.com](https://ccntf.ruan-cat.com)
- [dm.ruan-cat.com](https://dm.ruan-cat.com)
- [vc.ruan-cat.com](https://vc.ruan-cat.com)

[ccntf.ruan-cat.com](https://ccntf.ruan-cat.com) 和 [claude-notifier.ruan-cat.com](https://claude-notifier.ruan-cat.com) 是同一个站。

文档站不再把构建产物推到 Vercel。main 合并不部署这五个文档站。Turbo 远程缓存仍使用 Vercel token。

根目录不再锁定 `vercel` devDependency。要在这个仓库里用 Vercel CLI，执行 `pnpm dlx vercel@latest`。

## AI 插件

[![Claude Code Plugin Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fruan-cat%2Fmonorepo%2Fmain%2F.claude-plugin%2Fmarketplace.json&query=%24.metadata.version&label=Claude%20Code%20Plugin&color=blueviolet&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0id2hpdGUiPjxwYXRoIGQ9Ik0xMiAyQzYuNDggMiAyIDYuNDggMiAxMnM0LjQ4IDEwIDEwIDEwIDEwLTQuNDggMTAtMTBTMTcuNTIgMiAxMiAyem0wIDE4Yy00LjQyIDAtOC0zLjU4LTgtOHMzLjU4LTggOC04IDggMy41OCA4IDgtMy41OCA4LTggOHoiLz48cGF0aCBkPSJNMTIgNmMtMy4zMSAwLTYgMi42OS02IDZzMi42OSA2IDYgNiA2LTIuNjkgNi02LTIuNjktNi02LTZ6bTAgMTBjLTIuMjEgMC00LTEuNzktNC00czEuNzktNCA0LTQgNCAxLjc5IDQgNC0xLjc5IDQtNCA0eiIvPjwvc3ZnPg==)](https://github.com/ruan-cat/monorepo/tree/main/.claude-plugin)

三套插件分别进入 Claude Code、Cursor、Codex 的市场。版本以 [`.claude-plugin/marketplace.json`](./.claude-plugin/marketplace.json) 的 `metadata.version` 为准，Cursor 市场用同一个版本号。

- [`common-tools`](./ai-plugins/common-tools/README.md)：日常会用到的通用工具
- [`dev-skills`](./ai-plugins/dev-skills/README.md)：工程化开发技能
- [`low-frequency-skill`](./ai-plugins/low-frequency-skill/README.md)：不常用、也不常改的技能

在 [技能目录](./ai-plugins/docs/skills-catalog.md) 查看用途、版本和必要依赖。程序可读取 [`ai-plugins/skill-registry.json`](./ai-plugins/skill-registry.json)。

- [全局指令全文](./docs/global-ai-instructions.md)
- [全局、项目与局部指令怎么维护](./ai-plugins/docs/ai-instructions.md)
- [技能开发与维护](./ai-plugins/docs/skills-development.md)
- [安装本仓库技能](./ai-plugins/docs/use-vercel-skills-install.md)
- [AI Plugins 使用总览](./ai-plugins/docs/README.md)
- [Claude Code 插件市场](./.claude-plugin/README.md)
- [Cursor 插件市场](./.cursor-plugin/README.md)
- [Codex 插件市场](./.agents/plugins/README.md)

## 主要的包

### [`@ruan-cat/skill-router-mcp`](./packages/skill-router-mcp)

面向 ChatGPT Web Developer Mode 的只读 Skill Router MCP Worker。线上地址 <https://skill-router-mcp.1219043956.workers.dev>。不发布到 npm。

[![source](https://img.shields.io/badge/source-skill--router--mcp-yellow)](./packages/skill-router-mcp)

### [`@ruan-cat/vercel-deploy-tool`](./packages/vercel-deploy-tool)

自用的 Vercel 部署工具，用来部署复杂项目。文档在 <https://vc.ruan-cat.com>。

<!-- automd:badges color="yellow" name="@ruan-cat/vercel-deploy-tool" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vercel-deploy-tool?color=yellow)](https://npmjs.com/package/@ruan-cat/vercel-deploy-tool)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vercel-deploy-tool?color=yellow)](https://npm.chart.dev/@ruan-cat/vercel-deploy-tool)

<!-- /automd -->

### [`@ruan-cat/cf-build-notifier`](./packages/cf-build-notifier)

Cloudflare Workers 构建失败或取消时发邮件。实现是 Nitro v3 的 `cloudflare:queue` runtime hook，发信走 `send_email` binding。不发布到 npm。

[![source](https://img.shields.io/badge/source-cf--build--notifier-yellow)](./packages/cf-build-notifier)

### [`@ruan-cat/vitepress-preset-config`](./packages/vitepress-preset-config)

VitePress 项目的预设配置。文档在 <https://vitepress-preset.ruan-cat.com>。

<!-- automd:badges color="yellow" name="@ruan-cat/vitepress-preset-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vitepress-preset-config?color=yellow)](https://npmjs.com/package/@ruan-cat/vitepress-preset-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vitepress-preset-config?color=yellow)](https://npm.chart.dev/@ruan-cat/vitepress-preset-config)

<!-- /automd -->

### [`@ruan-cat/utils`](./packages/utils)

工具集合，js 和 ts 都直接提供。文档在 <https://utils.ruan-cat.com>。

<!-- automd:badges color="yellow" name="@ruan-cat/utils" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/utils?color=yellow)](https://npmjs.com/package/@ruan-cat/utils)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/utils?color=yellow)](https://npm.chart.dev/@ruan-cat/utils)

<!-- /automd -->

### [`@ruan-cat/domains`](./packages/domains)

为 `ruancat6312.top` 和 `ruan-cat.com` 准备域名常量。文档在 <https://dm.ruan-cat.com>。

<!-- automd:badges color="yellow" name="@ruan-cat/domains" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/domains?color=yellow)](https://npmjs.com/package/@ruan-cat/domains)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/domains?color=yellow)](https://npm.chart.dev/@ruan-cat/domains)

<!-- /automd -->

## 其他包

### [`@ruan-cat/dsh-tool-set-session-title`](./packages/dsh-tool-set-session-title)

给 deepseek-harness 当前会话钉一个标题。安装后模型工具名是 `set_session_title`。

<!-- automd:badges color="yellow" name="@ruan-cat/dsh-tool-set-session-title" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/dsh-tool-set-session-title?color=yellow)](https://npmjs.com/package/@ruan-cat/dsh-tool-set-session-title)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/dsh-tool-set-session-title?color=yellow)](https://npm.chart.dev/@ruan-cat/dsh-tool-set-session-title)

<!-- /automd -->

### [`@ruan-cat/claude-notifier`](./packages/claude-notifier)

在 Claude Code 任务完成后，发送 Windows 系统的全局通知。文档在 <https://ccntf.ruan-cat.com>，同一站点也使用 <https://claude-notifier.ruan-cat.com>。

<!-- automd:badges color="yellow" name="@ruan-cat/claude-notifier" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/claude-notifier?color=yellow)](https://npmjs.com/package/@ruan-cat/claude-notifier)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/claude-notifier?color=yellow)](https://npm.chart.dev/@ruan-cat/claude-notifier)

<!-- /automd -->

### [`@ruan-cat/commitlint-config`](./configs-package/commitlint-config)

一份 `commitlint.config.cjs`。

<!-- automd:badges color="yellow" name="@ruan-cat/commitlint-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/commitlint-config?color=yellow)](https://npmjs.com/package/@ruan-cat/commitlint-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/commitlint-config?color=yellow)](https://npm.chart.dev/@ruan-cat/commitlint-config)

<!-- /automd -->

### [`@ruan-cat/release-toolkit`](./packages/release-toolkit)

基于 changelogen 增强 changesets 工作流的发布工具包，提供语义化提交解析和 GitHub Release 同步。

<!-- automd:badges color="yellow" name="@ruan-cat/release-toolkit" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/release-toolkit?color=yellow)](https://npmjs.com/package/@ruan-cat/release-toolkit)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/release-toolkit?color=yellow)](https://npm.chart.dev/@ruan-cat/release-toolkit)

<!-- /automd -->

### [`@ruan-cat/taze-config`](./configs-package/taze-config)

一份 `taze.config.ts`。

<!-- automd:badges color="yellow" name="@ruan-cat/taze-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/taze-config?color=yellow)](https://npmjs.com/package/@ruan-cat/taze-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/taze-config?color=yellow)](https://npm.chart.dev/@ruan-cat/taze-config)

<!-- /automd -->

### [`@ruan-cat/vite-plugin-ts-alias`](./vite-plugins/vite-plugin-ts-alias)

把 tsconfig paths 转成 Vite alias。

<!-- automd:badges color="yellow" name="@ruan-cat/vite-plugin-ts-alias" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vite-plugin-ts-alias?color=yellow)](https://npmjs.com/package/@ruan-cat/vite-plugin-ts-alias)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vite-plugin-ts-alias?color=yellow)](https://npm.chart.dev/@ruan-cat/vite-plugin-ts-alias)

<!-- /automd -->

### [`@ruan-cat/generate-code-workspace`](./packages/generate-code-workspace)

按 `pnpm-workspace.yaml` 生成 VS Code 工作区文件。

<!-- automd:badges color="yellow" name="@ruan-cat/generate-code-workspace" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/generate-code-workspace?color=yellow)](https://npmjs.com/package/@ruan-cat/generate-code-workspace)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/generate-code-workspace?color=yellow)](https://npm.chart.dev/@ruan-cat/generate-code-workspace)

<!-- /automd -->

### [`@ruan-cat/vuepress-preset-config`](./packages/vuepress-preset-config)

VuePress 项目的预设配置。

<!-- automd:badges color="yellow" name="@ruan-cat/vuepress-preset-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vuepress-preset-config?color=yellow)](https://npmjs.com/package/@ruan-cat/vuepress-preset-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vuepress-preset-config?color=yellow)](https://npm.chart.dev/@ruan-cat/vuepress-preset-config)

<!-- /automd -->
