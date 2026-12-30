# 工程调研报告

本目录保存按日期组织的技术调查、选型依据及验证记录。此处先列出当前专题，历史报告保留原路径。

## Vercel 构建产物与依赖闭包

[复制了 924 个文件，为什么 Vercel 函数仍然缺包？](./26-1231-vercel-output-symlinks.md) 从贡献接口 500 追到搬运时的链接改写，附 Linux 双版本对照、最小复现、eams 历史复查入口和升级建议。贡献站已恢复，公共工具待修。

## 跨框架文档增强

[原站交互恢复与生产复验](26-1220-docs-enhance-parity.md) 是当前图标、浮动工具栏、完整查看器和焦点回归的验收入口。以下旧报告记录当时的简化实现。

[Web Components 与现代 HTML 能力调研](26-1219-docs-enhance.md) 说明 #170 的选型、兼容边界及浏览器验收方法。当前进度以 [OpenSpec 任务](../../openspec/changes/archive/26-1219-docs-enhance/tasks.md) 为准。

[三站真实浏览器验收与实拍](26-1220-docs-enhance-browser.md) 记录 Dot 三轮 Chromium 验收、修复前后数据和三站明暗对照图。

[Cloudflare Workers 生产部署与公网复验](26-1220-docs-enhance-production.md) 汇总生产入口、自动构建、Cloudflare 版本与 Dot 公开域名验收，和本地端口实测分开记录。
