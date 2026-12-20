# 三个文档增强验证站

[组件包](../../packages/docs-enhance/README.md) 共用本目录的三篇合成文章。prepare.mjs 在每次 dev 或 build 前复制文章到目标框架，直接修改目标副本会被覆盖。各站独立提供静态资源，不依赖运行时服务或私有站数据。

| Worker                 | 生产入口                                                  | 构建产物（相对站点目录） |
| ---------------------- | --------------------------------------------------------- | ------------------------ |
| docs-enhance-docus     | [Docus](https://docs-enhance-docus.ruan-cat.com/docs)     | .output/public           |
| docs-enhance-fumadocs  | [Fumadocs](https://docs-enhance-fumadocs.ruan-cat.com/)   | dist                     |
| docs-enhance-vitepress | [VitePress](https://docs-enhance-vitepress.ruan-cat.com/) | .vitepress/dist          |

## Workers Builds 配置

每站连接同一个仓库，生产分支 `dev`，根目录 `/`，关闭非生产分支预览。以下以 Docus 为例，另外两站将命令和路径中的 `docs-enhance-docus` 替换成表中 Worker 名。使用根 packageManager 锁定的 pnpm，Node 版本遵循仓库要求。

构建命令

```sh
pnpm --filter @ruan-cat/docs-enhance --filter docs-enhance-docus install --frozen-lockfile --ignore-scripts && pnpm --filter @ruan-cat/docs-enhance run build && pnpm --filter docs-enhance-docus run build
```

部署命令

```sh
pnpm --dir demos/docs-enhance-docus exec wrangler deploy
```

监听本项目录 `demos/docs-enhance-docus/**`，共享输入为 `packages/docs-enhance/**`、`demos/docs-enhance-content/**`、`scripts/run-automd.cjs`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`package.json` 和 `turbo.json`。站点构建直接调用包内命令，避免复用遗漏共享文章或站点产物的缓存。

Git 连接、触发器、构建授权需在 Cloudflare 独立配置。手工运行相同命令只部署一次，不能证明自动构建已启用。部署后检查根路径、文章直达与刷新、未知路径 404、静态资源、主题、全屏、键盘和剪贴板。回退时在对应 Worker 的 Deployments 选上一个已验证的版本，首次上线无旧版本时先排查或修复，不接管既有域名。
