# 文档增强组件的 Web Components 与现代 HTML 选型

Agent：Codex 与原生平台调研子代理 native。模型：GPT-6。日期：2026-12-19。

适用于 [PR #170](https://github.com/ruan-cat/monorepo/pull/170) 和 [设计决策](../../openspec/changes/archive/26-1219-docs-enhance/design.md)。版本来自 MDN Browser Compatibility Data，作为验证选点，不能替代实机结果。示例仅使用合成文章。

## 结论和分工

将工具栏做成自主自定义元素 `<rc-doc-toolbar>`，表格和图片保留在 Light DOM。由 Vue、React 或静态站点提供 SSR 正文，挂载后创建工具栏，原生 dialog 负责模态预览。这样静态 HTML 不需要 JSX 事件，Vue 仍持有原组件，禁用脚本也能读内容。工具栏应位于 table 外，避免浏览器纠正非法结构引起水合差异。

[WHATWG](https://html.spec.whatwg.org/multipage/custom-elements.html) 定义了自定义元素升级流程。[MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements) 记录了定制内置元素的 Safari 限制，故不扩展 table 本身。注册表按窗口共享，按窗口查重，模块导入时不求值 HTMLElement。遇到同名不同版本需要先确定兼容协议。挂载和销毁以正文根为单位，避免多次注册和重复点击。

## 浏览器决策矩阵

桌面版首次支持来自下列各接口的数据。支持某个属性不代表所有相关交互已经兼容。

| 能力与出处                                                                                                              | Chrome | Firefox | Safari | 首版取舍                                    |
| ----------------------------------------------------------------------------------------------------------------------- | -----: | ------: | -----: | ------------------------------------------- |
| [CustomElementRegistry](https://github.com/mdn/browser-compat-data/blob/main/api/CustomElementRegistry.json)            |     54 |      63 |   10.1 | 直接使用，不可用保留正文                    |
| [dialog.showModal](https://github.com/mdn/browser-compat-data/blob/main/api/HTMLDialogElement.json)                     |     37 |      98 |   15.4 | 直接使用，无支持时隐藏全屏                  |
| [popoverTargetElement](https://github.com/mdn/browser-compat-data/blob/main/api/HTMLButtonElement.json)                 |    114 |     125 |     17 | 非模态导出菜单候选，保留普通按钮            |
| [commandForElement](https://github.com/mdn/browser-compat-data/blob/main/api/HTMLButtonElement.json)                    |    135 |     144 |   26.2 | 可试验 commandfor，禁止原生和事件委托双触发 |
| [HTMLTemplateElement.shadowRootMode](https://github.com/mdn/browser-compat-data/blob/main/api/HTMLTemplateElement.json) |    111 |     123 |   16.4 | 仅指该属性，声明式影子根另行试验            |

[模态 dialog](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal) 在顶层呈现，放在正文根内仍继承变量。状态反馈在模态框打开后移入框内。检查焦点恢复、Esc、低动态效果和超宽表起点。[Popover](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API) 只能用于非模态操作。窄栏先使用 flex-wrap，后续按 [容器查询](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) 折叠菜单。可用 @supports 试验 [CSS 锚点定位](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Anchor_positioning)。

## 为什么先保留 Light DOM

1. 正文保留表格语义、脚注、样式与组件状态。只对标记为静态且通过二次检查的内容创建副本，保留原节点。有状态表格交给宿主。
2. 若样式冲突严重，可以只隔离工具栏。开放 Shadow DOM 通过 CSS 变量和 ::part 暴露接口。事件被重定向后，根节点不能再通过 target.closest 找内部按钮，需要发出 bubbles 和 composed 均为 true 的 CustomEvent。
3. [声明式 Shadow DOM](https://web.dev/articles/declarative-shadow-dom) 在完整 SSR 页面可用，但 [innerHTML](https://developer.mozilla.org/en-US/docs/Web/API/Element/innerHTML) 替换静态正文不会解析声明式根。对已有同模式根再次调用 [attachShadow](https://developer.mozilla.org/en-US/docs/Web/API/Element/attachShadow) 还会清空内容。首屏、软导航和重连必须分别验证。

## 框架与主题边界

- [Vue 自定义元素](https://vuejs.org/guide/extras/web-components.html) 直接写入模板时才需合并 isCustomElement 规则，仅匹配 rc-doc-。当前挂载后创建元素，不改全局编译配置。使用 onMounted / onBeforeUnmount，切页时主动刷新。
- [React 19](https://react.dev/blog/2024/12/05/react-19#support-for-custom-elements) 服务端会省略对象、函数、符号和 false 属性。保留首屏 [水合一致性](https://react.dev/reference/react-dom/client/hydrateRoot)，复杂参数挂载后传递。静态正文使用 DOM 委托，不能依赖 JSX 事件。
- [VitePress](https://github.com/vuejs/vitepress/blob/main/src/client/theme-default/styles/vars.css)、[Nuxt UI](https://ui.nuxt.com/docs/getting-started/theme/css-variables)、[Fumadocs](https://www.fumadocs.dev/docs/ui/theme) 分别映射 --vp-c-_、--ui-_、--color-fd-*。在宿主入口选定一次，颜色变化由 CSS 级联处理。外部 img 内的 SVG 不继承正文变量。当前仅预生成亮暗两图，任意品牌配色仍需评估 [内联 SVG 与颜色固化](https://github.com/lukilabs/beautiful-mermaid)。
- 参考 [Floating UI](https://github.com/floating-ui/floating-ui) 的 DOM 与框架分层。仅当非模态菜单需要碰撞检测时引入 computePosition、flip、shift 和 autoUpdate，关闭时停止监听。参考 Shiki 的 [Markdown-it](https://shiki.style/packages/markdown-it) 与 [rehype](https://shiki.style/packages/rehype) 分入口模式，复用宿主编译器。无需为表格引入高亮引擎。

## 实现中发现的差异

VitePress 1.6.4 默认表格 renderer 固定写出带 tabindex 的标签。首轮 build 成功但三页九张表均丢失源码。补回缺失属性后，三页表格数分别为 1、6、2，含图表的源码标记分别为 2、8、3。回归用例同时检查焦点属性和原文。Nuxt UI 默认表格可能转发属性到外层，Docus 样例显式渲染语义 table。Fumadocs 样例保留 UI 的表格组件，使用服务端静态内容。

## 后续浏览器验收

在三个 playground 记录提交、包版本、浏览器与系统版本、地址、控制台、水合警告、截图和下载内容。分别验证禁用脚本、A→B→A、弹窗中换色、窄屏、Esc、复制原文与图片、PNG/SVG 下载、减少动态效果。切换文章后检查每表仅一组控件，旧弹窗已销毁。静态整页导航和 SPA 软导航分开报告。私有 Common 与 QQ Bot Task 还需验证各自原有的查看器、回退和时间线。

## 程序验证记录

Codex Cloud 在 PR #170 的 `24af0e1` 使用 Node 24.24.0 与 pnpm 12.4.1 过滤冻结安装四个包。首次验证发现声明文件包含运行时初始化、React 静态 HTML 会归一化原文属性的 CRLF。更新至 `e8e2f8a` 后重新构建四包，5 项测试、严格声明检查、Fumadocs 的 CRLF 实验通过，Docus 9 张表均有可聚焦滚动容器。独立本地模拟 DOM 验证 Vue 刷新和 React A→B→A，未用它判定颜色。

三站分别使用工作区与同一个 pnpm pack 产物构建。第二轮临时移开核心 dist，三个消费者指向同一解包目录。云端 tarball 的 SHA-256 为 `6ecb0a70c791627232e61b39ce8008b57bc80b1ef0c001647d491830833b7e8b`。每轮结果如下。

| 消费端    | 页数 | 表格原文 | Mermaid 原文 | 亮暗 SVG |
| --------- | ---: | -------: | -----------: | -------: |
| Docus     |    3 |      9/9 |          4/4 |      8/8 |
| Fumadocs  |    3 |      9/9 |          4/4 |      8/8 |
| VitePress |    3 |      9/9 |          4/4 |      8/8 |

检查脚本首次在第 7 页停止，Docus 实际生成 docs.html，happy-dom 还会基于 about:blank 解析 Nuxt 的预加载地址。只修改读取路径并过滤检查副本中的 fetch 预加载，保留站点原始产物与全部断言。修正副本两轮均通过 9 页、39 个复制回调和销毁检查，本 PR 同步该修正。复制回调验证不包含系统剪贴板。

```sh
pnpm --filter '@ruan-cat/docs-enhance' --filter 'docs-enhance-*' install --frozen-lockfile --ignore-scripts
pnpm --filter @ruan-cat/docs-enhance run build
pnpm --filter @ruan-cat/docs-enhance run test
pnpm --filter 'docs-enhance-*' run build
node packages/docs-enhance/tests/playgrounds.mjs
```
