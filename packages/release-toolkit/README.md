# @ruan-cat/release-toolkit

<!-- automd:badges color=yellow -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/release-toolkit?color=yellow)](https://npmjs.com/package/@ruan-cat/release-toolkit)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/release-toolkit?color=yellow)](https://npm.chart.dev/@ruan-cat/release-toolkit)

<!-- /automd -->

基于 [changelogen](https://github.com/unjs/changelogen) 增强 [changesets](https://github.com/changesets/changesets) 工作流的发布工具包，提供语义化提交解析和 GitHub Release 同步功能。

## 特性

- 🚀 **完全兼容** - 与现有 changesets 工作流无缝集成，无需重构
- 📝 **语义增强** - 支持 emoji + conventional commits 格式的智能解析
- 🔄 **自动同步** - CHANGELOG.md 与 GitHub Release 内容完全一致
- 🎯 **类型安全** - 完整的 TypeScript 类型支持
- ⚡ **开箱即用** - 预配置了常用的提交类型和 emoji 映射

## 技术架构

本工具包包含三个核心模块。下图列出源码布局，使用时按快速开始中的公开入口导入。

```plain
@ruan-cat/release-toolkit/src/
├── plugins/changelog-with-changelogen    # changesets 自定义插件
├── scripts/sync-github-release           # GitHub Release 同步脚本
└── configs/changelogen.config            # changelogen 配置
```

### 工作流程

```mermaid
graph TB
    A[开发者提交 PR] --> B[PR 合并到 main]
    B --> C[GitHub Actions 触发]
    C --> D[changesets/action@v1]
    D --> E[自定义 changelog 插件]
    E --> F[语义提交解析]
    F --> G[生成增强版 CHANGELOG.md]
    G --> H[changesets 发布到 NPM]
    H --> I[GitHub Release 同步脚本]
    I --> J[创建/更新 GitHub Release]
```

## 安装

<!-- automd:pm-install name="@ruan-cat/release-toolkit" dev -->

```sh
# ✨ Auto-detect
npx nypm install -D @ruan-cat/release-toolkit

# npm
npm install -D @ruan-cat/release-toolkit

# yarn
yarn add -D @ruan-cat/release-toolkit

# pnpm
pnpm add -D @ruan-cat/release-toolkit

# bun
bun install -D @ruan-cat/release-toolkit

# deno
deno install --dev npm:@ruan-cat/release-toolkit
```

<!-- /automd -->

### 安装对等依赖

本包需要配合 `@changesets/cli` 使用。`typescript` 为可选依赖（用于类型检查）：

```sh
# pnpm（推荐）- 安装必需的对等依赖
pnpm add -D @ruan-cat/release-toolkit @changesets/cli

# pnpm - 同时安装可选的 typescript
pnpm add -D @ruan-cat/release-toolkit @changesets/cli typescript

# npm
npm install -D @ruan-cat/release-toolkit @changesets/cli

# yarn
yarn add -D @ruan-cat/release-toolkit @changesets/cli
```

> [!NOTE]
> `@changesets/cli` 是必需的对等依赖，用于版本管理和发布工作流。

## 快速开始

### 1. 更新 changesets 配置

修改 `.changeset/config.json`：

```json
{
	"$schema": "https://unpkg.com/@changesets/config@3.0.3/schema.json",
	"changelog": [
		"@ruan-cat/release-toolkit/plugins/changelog-with-changelogen",
		{
			"repo": "your-org/your-repo"
		}
	],
	"commit": false,
	"fixed": [],
	"linked": [],
	"access": "public",
	"baseBranch": "main",
	"updateInternalDependencies": "patch",
	"ignore": []
}
```

### 2. 创建 changelogen 配置

在项目根目录创建 `.config/changelogen.config.ts`：

```typescript
import { changelogConfig } from "@ruan-cat/release-toolkit";
export default changelogConfig;
```

### 3. 更新 GitHub Actions 工作流

以下同步步骤及脚本是消费项目的可选接入示例，调用方需自行安装 `tsx` 并使其在 `PATH` 中可用。包内的 `src/scripts/sync-github-release.ts` 以普通源码文件分发，首行使用 `vpx`，自行赋予执行权限后直接运行需要在 `PATH` 中提供 `vpx`。外部项目仍可显式执行 `tsx ./node_modules/@ruan-cat/release-toolkit/src/scripts/sync-github-release.ts`，无需额外安装 `vite-plus`。

在 `.github/workflows/release.yml` 中添加 GitHub Release 同步步骤：

```yaml
- name: 构建并发版
  id: changesets
  uses: changesets/action@v1
  with:
    publish: pnpm release
    version: pnpm run version
    commit: "📢 publish: release package(s)"
    title: "📢 publish: release package(s)"
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
    NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}

- name: 同步GitHub Release
  if: steps.changesets.outputs.published == 'true'
  run: tsx scripts/sync-github-release.ts
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
    PUBLISHED_PACKAGES: ${{ steps.changesets.outputs.publishedPackages }}
```

### 4. 创建同步脚本

在项目根目录 `scripts/sync-github-release.ts`：

```typescript
#!/usr/bin/env tsx
import { runSync } from "@ruan-cat/release-toolkit";

runSync().catch((error) => {
	console.error("Sync failed:", error);
	process.exit(1);
});
```

## 支持的提交格式

本工具支持多种提交消息格式：

### Emoji + Conventional Commits (推荐)

```plain
✨ feat(auth): 新增OAuth2.0登录功能
🐞 fix(api): 修复用户数据获取错误
📃 docs: 更新API文档和使用示例
🔨 build: 调整构建入口
```

### 纯 Conventional Commits

```plain
feat(auth): 新增OAuth2.0登录功能
fix(api): 修复用户数据获取错误
docs: 更新API文档
build: 升级依赖包版本
```

### 仅 Emoji

```plain
✨ 新增用户认证模块
🐞 修复登录页面显示bug
📃 完善README文档说明
```

## 生成效果对比

### 之前 (基础 changesets)

```markdown
- 增加发包配置避免部署信息打包。减少体积。 ([`b5b8d38`](https://github.com/...))
```

### 之后 (增强版)

```markdown
- 🔨 **build**: 增加发包配置避免部署信息打包。减少体积。 ([b5b8d38](https://github.com/...))
- ✨ **feat**(auth): 新增 OAuth2.0 登录支持 ([a1b2c3d](https://github.com/...))
- 📃 **docs**: 更新 API 文档和使用示例 ([e4f5g6h](https://github.com/...))
```

## API 文档

### changelogFunctions

changesets 自定义插件函数：

```typescript
import { changelogFunctions } from '@ruan-cat/release-toolkit'

// 在 .changeset/config.json 中使用
{
  "changelog": ["@ruan-cat/release-toolkit/plugins/changelog-with-changelogen"]
}
```

### GitHubReleaseSync

GitHub Release 同步类：

```typescript
import { GitHubReleaseSync } from "@ruan-cat/release-toolkit";

const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("缺少 GITHUB_TOKEN");
const sync = new GitHubReleaseSync({
	token,
	repository: "owner/repo",
});

await sync.syncFromChangesets([{ name: "@my/package", version: "1.0.0" }]);
```

### 配置工具

```typescript
import { changelogConfig } from "@ruan-cat/release-toolkit";

console.log(changelogConfig.types);
console.log(changelogConfig.scopeMap);
```

## 集成说明

### 与 @ruan-cat/commitlint-config 集成

提交前，项目可在 `commitlint.config.cjs` 启用 [skillScopes](https://github.com/ruan-cat/monorepo/blob/main/configs-package/commitlint-config/README.md#按项目启用技能范围)，按暂存文件校验技能名。生成日志时，本包复用提交头解析规则、类型和 emoji 映射，直接读取 Git 历史，无需再配置 `skillScopes`。

例如 `🐞 fix(git-commit): 说明 call(arg)!: 新语义` 会保留 `git-commit` 和完整摘要。摘要里的 `!:` 不会触发破坏性变更标记。标题中的 `fix(git-commit)!:` 或正文独立的 `BREAKING CHANGE:` 尾注会生成 `**BREAKING**`。参见 [可运行示例](https://github.com/ruan-cat/monorepo/blob/main/packages/release-toolkit/USAGE_EXAMPLE.md#从技能提交生成日志)。

### monorepo 支持

针对 monorepo 项目进行了优化：

- 自动识别包结构 (`packages/*/CHANGELOG.md`)
- 支持 scoped 包名处理
- 独立的 GitHub Release 标签 (`@scope/package@version`)

### 错误处理

- 提交信息解析失败时回退到基础格式
- 单个包同步失败不影响其他包处理
- 详细的日志输出便于问题排查

## 开发

本节为 monorepo 源码开发说明。使用 Node.js 24.24.0，pnpm 版本以仓库根 `package.json` 的 `packageManager` 为准。在根目录完成 `pnpm install --frozen-lockfile` 后，进入 `packages/release-toolkit` 执行以下命令。仓内 `vpx` 来自本包的开发依赖 `vite-plus`。直接运行 TypeScript 的 Emoji 解析测试无需先打包；涉及插件或构建本包时，需先按 `packages/release-toolkit/src/tests/README.md` 的工作区准备步骤生成内部依赖的构建产物，仅安装开发依赖还不够。

```bash
# Emoji 解析测试（直接运行 TypeScript）
pnpm test
# 或显式运行同一入口
pnpm exec vpx ./src/tests/run-tests.ts

# 开发模式
pnpm dev

# 构建
pnpm build

# 生成文档
pnpm prebuild
```

完整测试说明见源码目录 `packages/release-toolkit/src/tests/README.md`，包含插件的 Git 历史冒烟测试和构建后运行方式。

## 许可证

[MIT](../../LICENSE.md) License © 2024 [ruan-cat](https://github.com/ruan-cat)

## 相关项目

- [changesets](https://github.com/changesets/changesets) - 版本管理和发布工具
- [changelogen](https://github.com/unjs/changelogen) - 变更日志生成器
- [@ruan-cat/commitlint-config](https://www.npmjs.com/package/@ruan-cat/commitlint-config) - 提交信息规范配置

## 验证范围

仓内测试覆盖从真实 Git 历史生成单条、范围和分组日志。接入 monorepo 时还需核对各包的版本范围和发布结果。本仓的 Changesets 工作流当前使用 `@svitejs/changesets-changelog-github-compact`，上面的插件接入和 GitHub Release 同步是可选示例。

## 随包说明

CommonJS 类型声明包含 changelogen 的类型定义，适用包内 `LICENSE.md` 的 MIT 条款。Copyright (c) Pooya Parsa <pooya@pi0.io>。
