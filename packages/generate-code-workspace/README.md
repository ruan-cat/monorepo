# 生成工作区文件

<!-- automd:badges color="yellow" name="@ruan-cat/generate-code-workspace" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/generate-code-workspace?color=yellow)](https://npmjs.com/package/@ruan-cat/generate-code-workspace)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/generate-code-workspace?color=yellow)](https://npm.chart.dev/@ruan-cat/generate-code-workspace)

<!-- /automd -->

本库用于生成工作区文件。

## 安装

<!-- automd:pm-install name="@ruan-cat/generate-code-workspace" dev -->

```sh
# ✨ Auto-detect
npx nypm install -D @ruan-cat/generate-code-workspace

# npm
npm install -D @ruan-cat/generate-code-workspace

# yarn
yarn add -D @ruan-cat/generate-code-workspace

# pnpm
pnpm add -D @ruan-cat/generate-code-workspace

# bun
bun install -D @ruan-cat/generate-code-workspace

# deno
deno install --dev npm:@ruan-cat/generate-code-workspace
```

<!-- /automd -->

本库应当作为开发环境依赖。使用 Node.js 24.24.0 或更高版本。

本库保留 TypeScript 源码入口，`tsx` 是可选对等依赖：不安装它也可以安装本库，但以下两种调用方式需要用户自行安装与对等依赖版本一致的运行器，例如 `pnpm add -D tsx@4.19.3`。在 Node.js 24.24.0 中，原生 TypeScript 类型剥离不能直接运行此依赖中的源码。

从包含 `pnpm-workspace.yaml` 的工作区根目录运行命令；匹配的子包应有含 `name` 字段的 `package.json`，根目录的 `.vscode/settings.json` 可选。

## 使用方式

### 函数用法

<details>

<summary>
函数用法
</summary>

```ts
// scripts/generate.code-workspace.ts
import { generateCodeWorkspace } from "@ruan-cat/generate-code-workspace";
generateCodeWorkspace("monorepo单仓");
```

```json
{
	"scripts": {
		"code-workspace:create": "tsx ./scripts/generate.code-workspace.ts"
	}
}
```

</details>

### 命令行传参

```ts
// scripts/generate.code-workspace.ts
import "@ruan-cat/generate-code-workspace";
```

```json
{
	"scripts": {
		"code-workspace:create": "tsx ./scripts/generate.code-workspace.ts --name=monorepo单仓"
	}
}
```

### 使用 Node.js 注册 tsx 加载器

如果已安装上述版本的 `tsx`，也可以保留相同的 TypeScript 入口，由 Node.js 注册它的加载器，而不直接调用 `tsx` CLI。根据上面选择的用法，分别执行：

```sh
# 函数用法
node --import tsx ./scripts/generate.code-workspace.ts

# 命令行传参
node --import tsx ./scripts/generate.code-workspace.ts --name=monorepo单仓
```

## 更新日志

[CHANGELOG.md](./CHANGELOG.md)

<!-- 尝试触发部署 -->
