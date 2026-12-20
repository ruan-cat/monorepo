---
order: 4
---

# 扩展配置

`setUserConfig()` 的第二个参数 `extraConfig` 用于调整预设内置插件和 Teek 配置：

```ts
const config = setUserConfig(
	{
		title: "我的文档站",
	},
	{
		plugins: {
			gitChangelog: {
				repoURL: () => "https://github.com/your-org/your-repo",
				maxGitLogCount: 20,
			},
		},
		teekConfig: {
			codeBlock: { collapseHeight: 500 },
		},
	},
);
```

## 文档增强

同时使用预设的 `setUserConfig` 和 [主题入口](./site-and-theme.md#使用预设主题) 后默认启用 [表格增强](../features/markdown-table.md) 和 [Mermaid 查看器](../features/mermaid.md)。无需再注册同一套插件。仅对可信的静态文档启用，静态图需要站点允许 `data:` 图片。

```ts
import { setUserConfig } from "@ruan-cat/vitepress-preset-config/config";

export default setUserConfig(
	{ markdown: { lineNumbers: false } },
	{ docsEnhance: { table: true, mermaid: "auto" } },
);
```

| 第二个参数中的设置                   | 行为                                                               |
| ------------------------------------ | ------------------------------------------------------------------ |
| `docsEnhance: { mermaid: "auto" }`   | 默认先生成静态双色图，失败时交给旧组件。普通围栏保持原渲染         |
| `docsEnhance: { mermaid: "legacy" }` | 保留旧版 Mermaid 组件的渲染和工具栏，表格仍增强                    |
| `docsEnhance: { mermaid: false }`    | 不接管 Mermaid 围栏，可在自己的 `markdown.config` 中注册其他渲染器 |
| `docsEnhance: { table: false }`      | 保留普通 Markdown 表格，图表按默认方案渲染                         |
| `docsEnhance: false`                 | 关闭两项新增强，保留旧版 Mermaid 组件渲染                          |

预设先安装内置插件，随后调用用户的 `markdown.config(md)` 一次。自行改写 `md.renderer.rules.fence` 时，保留前一个处理器并转发不匹配的语言。若使用自己的 Mermaid 插件，推荐设置 `mermaid: false`。显式使用的 `<Mermaid>` 全局组件仍可用。

## 内置插件

下列插件默认均会启用。传入配置对象可调整选项，传入 `false` 可关闭：

| 字段                                  | 用途                                      | 典型处理                                               |
| ------------------------------------- | ----------------------------------------- | ------------------------------------------------------ |
| `plugins.llmstxt`                     | 生成 LLM 可读的文档索引                   | 使用 `ignoreFiles` 排除内部目录，或设为 `false` 关闭。 |
| `plugins.gitChangelog`                | 在页面中读取 Git 变更日志                 | 覆盖 `repoURL`；不需要提交信息时设为 `false`。         |
| `plugins.gitChangelogMarkdownSection` | 为 Markdown 页面提供 Git 变更日志区块能力 | 不需要时设为 `false`。                                 |

### LLM 文档索引

```ts
const config = setUserConfig(
	{},
	{
		plugins: {
			llmstxt: {
				ignoreFiles: ["internal/**", "drafts/**"],
			},
		},
	},
);
```

### Git 变更日志

预设的默认仓库地址是 `ruan-cat/monorepo`。在你的项目中应覆盖为真实仓库：

```ts
const config = setUserConfig(
	{},
	{
		plugins: {
			gitChangelog: {
				repoURL: () => "https://github.com/your-org/your-repo",
				maxGitLogCount: 30,
			},
		},
	},
);
```

私有知识库或没有 Git 历史的静态站可关闭两项 Git 功能：

```ts
const config = setUserConfig(
	{},
	{
		plugins: {
			gitChangelog: false,
			gitChangelogMarkdownSection: false,
		},
	},
);
```

## Teek 配置

`teekConfig` 会与预设默认的 Teek 配置深度合并，只写需要改动的部分：

```ts
const config = setUserConfig(
	{},
	{
		teekConfig: {
			codeBlock: {
				collapseHeight: 500,
				overlayHeight: 280,
			},
		},
	},
);
```

完整字段请查阅 [Teek 配置参考](https://vp.teek.top/reference/config.html)。

## 覆盖顺序

预设在合并第一个 `config` 参数后，会重新设置 `vite.plugins` 与 `extends`：

- 不要在第一个参数的 `extends` 中配置 Teek；请改用 `extraConfig.teekConfig`。
- 第一个参数中手写的 `vite.plugins` 会被内置插件列表覆盖。需要自己的 Vite 插件时，在 `setUserConfig()` 返回后追加。

```ts
const config = setUserConfig(
	{},
	{
		plugins: { llmstxt: false },
	},
);

config.vite ??= {};
config.vite.plugins = [...(config.vite.plugins ?? []), myVitePlugin()];
```
