# 原站交互恢复与生产复验

Agent：Codex（GPT-6）、Dot 云电脑、GPT-6.2 Astra High。日期：2026-12-20。对应 [#173](https://github.com/ruan-cat/monorepo/pull/173)、[#174](https://github.com/ruan-cat/monorepo/pull/174)、[#175](https://github.com/ruan-cat/monorepo/pull/175) 和 [OpenSpec](../../openspec/changes/archive/26-1219-docs-enhance/tasks.md)。

## 用户验收退回

用户反馈三个演示站的表格图标丢失，Mermaid 的正文操作和打开后的界面与两个原站差异很大。对照本机指定的 Chrome 159 两个原始页面、原站测试和实际源码，确认旧版组件仅输出文字按钮和简化图片弹窗。前几轮虽然测到了复制与下载，未检查来源站的图标、悬停布局和完整查看器。此前的浏览器、部署报告仅描述各自版本，不再作为当前交互的验收结论。

## 基准与执行

- 表格依据 Common ProseTable 和 QQ 静态正文，检查 16px Lucide 图标、图文控件尺寸 106×40、水平和垂直间距 8px、可见单元格右缘、复制反馈、关闭图标和焦点。
- 图表使用两个来源站相同的 DiagView 1.2、Panzoom 和中文补丁，检查悬停的三枚操作图标、可展开的 Mermaid 源码、图面及键盘入口、搜索命中、侧栏、旋转、演示模式、主题、透明背景、下载与复制。区分 Markdown 原文和 SVG 源码。仅在合成语料中复现，不发布来源站文章。
- [浏览器用例](../../packages/docs-enhance/tests/browser-parity.mjs) 移植自 Common 的 prose-table、mermaid 及 QQ 的 mermaid-viewer 用例。分支传入候选站点 URL，部署后传正式域名。独立审图检查图面、窄屏、内容和输出文件，不能用按钮数量代替实际功能。
- 候选 `9e79aef` 单元测试通过但清洗后出现黑图，`90e03ab` 去除样式内远程导入、隔离调色板，修复搜索穿透和表格错位。VitePress 首次退出时宿主 popstate 重建图面，`0340fbd` 通过三站脚本和五种独立焦点组合。锚点路径随后单独复现，加入真实 Tab 断言和标题焦点检查。

## 生产证据

[第一轮 5195d81](https://github.com/ruan-cat/monorepo/commit/5195d8113b68c463f8b4a5b2eea1fbd64e53624f) 在三个公开 HTTPS 站点执行了 PNG、JPEG、SVG、复制 SVG、WebP、PDF 和图片剪贴板，共 21/21。实际 PDF 解码为单页并检查文字和箭线，透明 PNG 校验像素 alpha。三站均检查了实际平移和分享链接新上下文重开。原版浏览器脚本通过后，Astra 独立发现先点目录锚点再退出会丢焦点，本轮不能作为该场景通过的依据。

[第二轮 418600f](https://github.com/ruan-cat/monorepo/commit/418600f13e24ae9d1f144bd9ad17f0f7ab3eded9) 变更 VitePress 主题路由和浏览器断言，未修改导出实现。三个 dev 自动构建均成功，真实 Tab 后的三种锚点退出、未使用锚点、往返导航、分享恢复共 6/6 通过。独立检查发现亮色 Docus 图标对比只有 2.47:1。

| 生产入口                                                  | 418600f 时的 Worker 版本               |
| --------------------------------------------------------- | -------------------------------------- |
| [Docus](https://docs-enhance-docus.ruan-cat.com/docs)     | `ef7c2892-9b31-4195-b7a5-f0e79daa026d` |
| [Fumadocs](https://docs-enhance-fumadocs.ruan-cat.com/)   | `cf87c824-0cf7-4f59-8a01-f85b9bbce235` |
| [VitePress](https://docs-enhance-vitepress.ruan-cat.com/) | `c85580b3-421e-4a88-80a3-85a7fb2e3676` |

[第三轮 e015e73](https://github.com/ruan-cat/monorepo/commit/e015e734b70ce50285679f2838a7d1fd54ae9174) 补回原站图标的前景混色、增强小屏连线。分支 `360a954` 三站原版脚本通过。390px 六组亮暗实测中，箭杆最低 3.76:1，图标最低 3.92:1，12 张下载 PNG 逐张解码检查内容。

| 正式站    | e015e73 生产版本（实测时流量 100%）    |
| --------- | -------------------------------------- |
| Docus     | `5292d8b9-2818-4d1c-8d01-8246edcc4739` |
| Fumadocs  | `956283b5-7310-4373-a451-de3caea6fc78` |
| VitePress | `029a955b-e3c9-4607-a019-06094f7d9aac` |

Cloudflare 的构建分支、提交、部署日志和各站当前版本逐一核对过。首轮实际验证全格式导出；后两轮侧重焦点、主题和线条，不将前轮证据当作后轮全格式实测。

最终生产实测使用 Dot 云电脑 Chromium 145.0.7632.6、真实 HTTPS 和全新浏览器上下文。原版脚本 SHA-256 为 `307f383a779a8c7ac294396b5aa91d4fbbfa3c0a8d759c02bc17b1213488bfab`，三站通过。亮暗桌面和 390px 共 12/12，VitePress 真实 Tab、三种退出与跨页分享对照 6/6。图标最低 3.92:1，箭杆桌面最低 3.42:1、窄屏最低 3.76:1。解码 24 张实际下载的 PNG，并额外核验 Docus 亮色 SVG 和单页 PDF。Fumadocs 窄屏暗色菜单底部首次主题探针超时，使用实际主题开关重试后通过。

## 限制与复查

- 默认 100% 展开浮动菜单可能覆盖最右节点，可收起菜单或缩小平移。实拍分别记录初始、缩小到 50% 和滚动到底的状态。PDF 依赖外部库，CDN 不可达时可能降级到 PNG，不能把降级当作 PDF 通过。
- 390px 为触屏仿真，未覆盖实体手机、其他浏览器或 macOS 系统快捷键。检验共享组件与原站可见交互，不等于已经将包替换进私有项目或 VitePress 预设。
- 最终附件 RDI-parity-prod-e015e73.zip 的 175 条校验和全部匹配。离线打开 index.html，按站查看原始图、实际导出和测量。附件 SHA-256 为 `802077b6c38f4075615059c79c2abe29ad0f0c4524e25bcc818b5affd4cac89b`。原站私有文章截图不进入仓库。
