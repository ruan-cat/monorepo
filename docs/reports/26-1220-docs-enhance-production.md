# 三个文档验证站的 Cloudflare Workers 生产验收

> 本文保留旧版验收记录。表格图标和 Mermaid 完整交互曾遗漏，请以 [原站对照与生产复验](26-1220-docs-enhance-parity.md) 为准。

Agent：Codex（GPT-6）负责配置、部署和版本核对，Grok Build（grok-4.7）协助修复，Dot 与 GPT-6.2 Astra High 负责公网浏览器验收及独立复核。日期：2026-12-20。

## 上线入口与版本

[部署说明](../../demos/docs-enhance-content/README.md) · [OpenSpec 清单](../../openspec/changes/archive/26-1219-docs-enhance/tasks.md) · [先前的环回地址浏览器验证](26-1220-docs-enhance-browser.md)

| 站点      | 基础页                                               | 压力页                                                     | 换页                                                            | Cloudflare 生产版本                    |
| --------- | ---------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------- |
| Docus     | [基础](https://docs-enhance-docus.ruan-cat.com/docs) | [压力](https://docs-enhance-docus.ruan-cat.com/docs/cases) | [换页](https://docs-enhance-docus.ruan-cat.com/docs/navigation) | `7e204c37-9d11-4288-ae05-f406bd1f2ca7` |
| Fumadocs  | [基础](https://docs-enhance-fumadocs.ruan-cat.com/)  | [压力](https://docs-enhance-fumadocs.ruan-cat.com/cases)   | [换页](https://docs-enhance-fumadocs.ruan-cat.com/navigation)   | `7a6c3c37-f94a-46fc-91f9-08721559ccf3` |
| VitePress | [基础](https://docs-enhance-vitepress.ruan-cat.com/) | [压力](https://docs-enhance-vitepress.ruan-cat.com/cases)  | [换页](https://docs-enhance-vitepress.ruan-cat.com/navigation)  | `f3acd183-2461-4c09-a577-3ac318cfe248` |

对应 [dev 的 561379b](https://github.com/ruan-cat/monorepo/commit/561379bdb3d951816b8b1358456a557b28ef1f50)。逐站核对 Workers Builds 的分支与提交，再将部署日志 Current Version ID 与当前流量分配比较，三站均匹配，流量均为 100%。公开响应本身未提供 Git SHA。

## 交付与触发

1. [#170](https://github.com/ruan-cat/monorepo/pull/170) 合入 `da9eff4`，Wrangler 首发三个静态 Worker。随后通过独立登录的 Cloudflare CLI 复用现有文档站仓库连接和构建授权，每站一个触发器，仅监听 dev，关闭预览。该提交手工触发的三次 Workers Builds 均成功。
2. [#171](https://github.com/ruan-cat/monorepo/pull/171) 合入 `a265279`，命中共享 CSS，三个 Worker 自动重建成功。Docus 正文表格链接未悬停时，亮色从 2.474:1 升至 5.935:1，暗色为 10.977:1。禁用 JS 后仍为 2.474:1，原因是主题标记仅在挂载后出现。
3. [#172](https://github.com/ruan-cat/monorepo/pull/172) 合入 `561379b`，Docus 在 SSR 输出主题与作用域标记，同时更新共享产物测试。新增断言对旧产物失败，修复后三站 9 页全部通过。Git 推送再次触发三站自动构建，GitHub dev 测试通过。公开 HTML 三页直接包含主题标记，未预设客户端就绪状态。

## 验收范围

本机通过 TLS 1.3 验证三个生产主机名及 Google Trust Services 签发的边缘证书。Dot 出口终止 TLS，其浏览器测量不能代替本机证书验证。首轮并发访问出现间歇 HTTP 429 和 Nuxt/WASM 异常，低负荷重试通过；第二轮未再出现 429。不据此认定生产容量或断言异常根因。

## 最终公网复测

Dot 云电脑使用 Chromium 145.0.7632.6，GPT-6.2 Astra High 独立核对颜色和截图。全程请求正式 HTTPS 域名。18 张桌面截图覆盖三站的亮暗正文、全屏表格与 Mermaid 查看器，另有 390×844 触屏仿真和故障对照。最终归档 `RDI170-prod-561379b.zip` 含 83 张本轮原图，184 项 SHA-256 全部匹配，四份审核页的本地引用均存在。归档 SHA-256 为 `716bfd5f823d45740fa2e297a3dacc926ea2dc42d34d4f4ff0c437016cd3580a`。

- 三站 9 页、39 次真实文本复制、54 份图表导出与剪贴板样本通过。深链接刷新、.html 规范跳转与未知路径 404 已实测。最终串行检查未见 429。
- Docus 禁用 JS 的亮色正文链接对比度由 2.474:1 提升至 5.935:1。三页静态正文可读，无失效的增强工具栏。启用 JS 后，焦点、显式颜色、全屏搜索隔离和站内换页通过，三个 payload 与 SQLite WASM 均返回 200。
- 禁用 JS 时 Docus 宿主站头搜索仍显示，点击无响应。此限制独立于正文增强控件。VitePress 出现 Inter 字体预加载未及时使用提示。Fumadocs 是整页跳转，不能据此推断 React 水合。未覆盖实体手机、其他浏览器、macOS 原生快捷键或三个实际接入项目。
