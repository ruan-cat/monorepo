# Vue / React 文档交互共享原型

这是 **草案**，不是 npm 包，也不是对 Common 或 QQ Bot Task 的上线修改。目的是把两站重复实现的表格、Mermaid 工具栏、全屏和视觉规则抽成一份可运行的代码，同时保住各自的 Markdown 渲染办法。先评审边界，再决定是否成为独立包。不改根工作区依赖，不发包，不部署，也不移除两站现有实现。

## 为什么不是统一成某个框架

Docus / Nuxt Content 的 prose 表格由 Vue 管理，现有方案用 Teleport 移动原表。Fumadocs 的 MDX 正文通过 React 服务端生成静态 HTML，浏览器里不存在每个表格的 React 事件，当前由正文容器代理操作。如果把完整组件写成 React、Vue 或 Shadow DOM 版本再强制另一方重渲染，就会丢掉至少一个站点的现有首屏或内容边界。

本草案选择 **SSR HTML 契约 + 一个共享 DOM 控制器 + 普通 CSS**：

```mermaid
flowchart LR
  V["Docus: Nuxt Content / Vue"] --> M["语义 HTML + data-rdi 契约"]
  R["Fumadocs: 静态 MDX / React"] --> M
  M --> E["enhanceDocs 正文根"]
  E --> T["表格复制 / 全屏"]
  E --> G["Mermaid 工具栏 / 查看器"]
  C["共享 CSS + 站点令牌"] --> T
  C --> G
```

| 边界           | 宿主继续负责                                                                | 原型共享                                                                                  |
| -------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 表格编译与 SSR | 按站点准确截取 Markdown 原文，保留 caption、链接、表头和正文 HTML           | 原样复制；静态表格预览，重写预览 ID 和表头引用，保留正文锚点                              |
| Mermaid 渲染   | 决定服务端/客户端渲染路径、图型支持、清洗和错误回退                         | 接收两张由宿主可信渲染器生成的 SVG 图片；共享复制图片、PNG/SVG 导出、浏览器缩放和画布主题 |
| 框架生命周期   | Vue 在 `onMounted` 挂载；React 用正文根的 `useEffect`，正文替换或卸载时清理 | 事件委托、原生 dialog、焦点归还、入退场、资源清理                                         |
| 视觉           | 站点映射背景、文字、主色、边框和暗色状态                                    | 按钮样式、焦点环、间距、滚动、窄屏布局、居中与减少动态效果                                |

默认不接受任意 Markdown 中伪造的组件标记。正式适配器必须只从受控编译/渲染组件产生此契约，不对未经信任的任意 HTML 调用增强。原型不往页面注入 raw SVG：以图片方式展示，避免 SVG 定义、选择器和 ID 跨图冲突；这也意味着不能选择 SVG 节点文字。不要在这个层加站点的 Markdown 解析器或通用 HTML 清洗器。

## 现在就能验证

```sh
cd demos/docs-interaction-prototype/fixture
npm ci
npm test
npm run build
npx playwright install chromium
npm run browser
node server.mjs
```

服务仅监听本机 `127.0.0.1:4173`。打开 `/vue.html` 与 `/react.html`；前者真实运行 Vue SSR 和 hydrate，后者真实运行 React SSR/ hydrate，而正文走 `renderToStaticMarkup`。合成数据，不连接实际站点或依赖其账号。已安装 Chromium 可用 `CHROME_PATH=/absolute/path` 代替下载；设置 `RDI_SHOTS` 可输出截图。基线分支没有这两个原型页面，不把生产页面当同页截图。

正式集成后的验证不能用这个原型替代。完整接入计划、已测和未测矩阵见 [DESIGN.md](./DESIGN.md)。
