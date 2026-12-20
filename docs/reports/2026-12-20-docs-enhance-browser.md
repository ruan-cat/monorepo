# 三站真实浏览器验收与实拍

> 本文保留旧版验收记录。表格图标和 Mermaid 完整交互曾遗漏，请以 [原站对照与生产复验](2026-12-20-docs-enhance-parity.md) 为准。

Agent：Codex（GPT-6），Dot 云电脑与 GPT-6.2 Astra High。日期：2026-12-20。对应 [PR #170](https://github.com/ruan-cat/monorepo/pull/170) 和 [OpenSpec](../../openspec/changes/26-1219-docs-enhance/tasks.md)。

Dot 在独立云电脑运行 Chromium Headless Shell 145.0.7632.6。首轮两名 Astra Max 未能启动，后两轮由 Astra High 独立审图、核对测量。Grok Build 参与修复，Codex 集成和复核。最终测试提交 [6ae671a](https://github.com/ruan-cat/monorepo/commit/6ae671ab5376453bfb7cd77dabc468d5a45b6704)，核心 8/8、三站生产构建及 9 页程序检查通过。

## 三轮回归

| 首次发现与复现                                        | 修复及复验                                                                                                                   |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| c4f95e7 三站压力页中文节点 ID 生成零尺寸 SVG          | 00d9588 检查亮暗画布。保留失败围栏，补充 ASCII ID 与中文标签对照。启用和禁用 JS 均可读，无空查看器。有效图可预览、复制和导出 |
| Docus 亮色全屏链接文字与关闭按钮焦点对比度 2.47:1     | 43f002b 调整默认主色混合，复测 5.94:1，显式覆盖仍生效                                                                        |
| Fumadocs 整页切换丢失暗色，VitePress 单元格忽略边框色 | 43f002b 在会话中保留主题，禁用存储时当页可用。边框随亮暗及显式变量变化                                                       |
| 43f002b Docus 表格中 Ctrl+K 叠加搜索                  | 6ae671a 表格和图形弹窗内仅一个对话框，Esc 恢复焦点，关闭后 Ctrl+K 可正常搜索                                                 |
| 三站表格内链接自身焦点轮廓偏淡                        | 6ae671a 在亮暗模式 Tab 到链接并等待过渡结束，轮廓与背景对比最低 10.13:1                                                      |
| 时序图消息文字对比度约 2.31:1 和 3.50:1               | 6ae671a 显式使用渲染器 muted 色，复测 7.58:1 和 11.79:1。两主题的 SVG 与查看器一致，时序图下载和剪贴板 PNG 解码后逐像素一致  |

## 截图

每站按正文、全屏表格、Mermaid 查看器排列，上行亮色，下行暗色。来自本轮 1440×900 原始截图，仅用公开合成资料。完整离线审核包 RDI170-6ae671a-review.zip 包含 80 张本轮原图（其中 18 张桌面三态）、测量与报告，186 项校验和已核对。归档 SHA-256 为 `923acabd75361c67b2b5d40ec1640159ec920188153bc13a0cf6942b304e3f52`。

### Docus

![Docus 亮暗主题三态](2026-12-20-docs-enhance/docus-desktop.png)

### Fumadocs

![Fumadocs 亮暗主题三态](2026-12-20-docs-enhance/fumadocs-desktop.png)

### VitePress

![VitePress 亮暗主题三态](2026-12-20-docs-enhance/vitepress-desktop.png)

## 验收边界

三站验证了明暗、缺失变量回退、显式覆盖、触屏滚动、减少动态效果、焦点、剪贴板、下载和往返导航。弹窗开启时通过宿主主题类切换。未见页面错误或水合警告。Docus 和 VitePress 为软导航，Fumadocs 示例是静态 HTML 整页导航，不覆盖 React 水合。390×844 为 Chromium 触屏仿真，密集图可放大至 200% 后滚动查看。未覆盖实体手机、真实 macOS 快捷键、其他浏览器、生产 CSP 或三个实际接入方。
