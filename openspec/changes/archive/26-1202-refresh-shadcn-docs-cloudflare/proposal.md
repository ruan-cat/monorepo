# 提案：修正 init-shadcn-docs-nuxt 的 Nuxt 4 与 Cloudflare 口径

## 1. 为什么要改

2026-12-02，SmallAliceWeb 的 `packages/ai-vue-doc` 已用 Nuxt 4.6.4 和 nitropack 2.14.0 发布到 Worker `small-alice-ai-vue-doc`，域名 `https://ai-vue-doc.ruan-cat.com`。浏览器里首页标题、暗色切换和 `/components` 都可用。运行时仍是 Nitro 2，不是 Nitro 3。

技能 `init-shadcn-docs-nuxt` 1.9.3 的 `references/nuxt4-upgrade.md` 仍把 Nuxt 4 的唯一运行时写成 nitropack 2.13.6，并把 Vercel Git-integration 写成默认生产通道。这两处会把后续代理带去追补丁版本，或去找已经不存在的 Vercel 项目。

## 2. 技能落后在哪里

|              技能原文              |                                     这次的事实                                      |
| :--------------------------------: | :---------------------------------------------------------------------------------: |
| Nuxt 4 必须用内置 nitropack 2.13.6 |               Nuxt 4.6.4 解析到 nitropack 2.14.0，大版本仍是 Nitro 2                |
| 默认通道是 Vercel Git-integration  |           monorepo 文档站和 SmallAliceWeb 现行生产都是 Cloudflare Worker            |
| Cloudflare 只被记成需要另验的一行  | 没有 `cloudflare-module`、`wrangler.toml` 的 `[[routes]]`、以及按依赖目录监听的写法 |

## 3. 打算怎么改技能

1. 版本矩阵改成「Nitro 2 线」。2.14.0 可以被接受。禁止为了追回 2.13.6 去写 override。禁止把 Nitro 3 塞进文档站。
2. 增加 Cloudflare Worker 配方：`NITRO_PRESET=cloudflare-module`，`deployConfig` 与 `nodeCompat`，包内 `wrangler.toml` 用 `custom_domain = true`。默认 `nuxt build` 保持 node-server。
3. 路径监听写成「本包 + workspace 依赖包 + lockfile + workspace 配置」，不要监听整仓。
4. Vercel Git-integration 降成可选通道，不再写成唯一生产入口。
