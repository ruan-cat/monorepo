## Context

[原型差异](../../../demos/docs-interaction-prototype/DESIGN.md) 与 [浏览器能力调研](../../../docs/reports/2026-12-19-docs-enhance.md)。Fumadocs 的静态正文没有 JSX 事件，Vue 表格可能管理有状态单元格。VitePress 预设已有 Mermaid 组件。

## Goals / Non-Goals

同一发布包，三个私有消费者。近期先能从普通文章编译出有用的 SSR 结果，再在真实 Common、QQ Bot Task 逐站回接。长期支持 Docus 二次封装。首版不重写布局引擎、不要求统一查看器、不改生产站。

## Decisions

1. 参照 Floating UI 将浏览器逻辑与框架生命周期分开。根入口安全导入，/vue 与 /react 只引入本框架。原生自定义元素只拥有控件，正文保留 Light DOM，原生 dialog 放在正文作用域内。按根幂等安装与清理，路由变动由适配器刷新。
2. 参照 Shiki 分开 Markdown-it 与 remark。源码从位置切片，保留换行和转义，不能获取时隐藏复制。只预览明确静态且没有活动控件的表格。编译器生成可信图，无法渲染保留围栏。宿主能继续提供图片与 DiagView，保留 Docus 严格回退与 QQ timeline。提取工具栏与导出时避免内联任意 SVG。
3. VitePress 仅通过 markdown.config 内的 md.use 和主题生命周期接入，禁止 withDocsEnhance(config) 嵌套，也不覆盖已有 fence、路由和应用钩子。渲染插件按需启用，避免双重渲染。
4. 显式组件变量优先，宿主适配器选择 --ui-_、--color-fd-_、--vp-c-*，缺失时使用本地亮暗回退。图片本身不继承父 CSS，预渲染双色与任意品牌换色分开验收。
5. 同一份合成文章由三个真框架消费。无 JS 先查 HTML，程序检查通过再在 Dot 做浏览器矩阵。对打包 tarball 单独安装，确保无 monorepo 隐式依赖。

## 原站能力恢复

按 Common 的 ProseTable、ProsePre 与 QQ 的静态正文接入和双方共享的 DiagView 1.2 中文补丁建立验收基准。原先将完整查看器推迟到私有站回接阶段，导致演示站只验收了图片缩放和下载。现改为包内动态加载相同的查看器与 Panzoom，正式构建包含中文补丁。SSR 仍交付图片；客户端严格清洗后只增强自有节点，保留源码复制和故障降级。测试同时覆盖可见图标、控件位置和可执行操作。

## 生产交付

复用已有文档站的静态 Worker、自定义域名、dev 生产分支和关闭预览的约定。各站仅上传自己的输出目录。依次构建核心与目标站点，避免共享文章变化被站点缓存忽略。构建命令、监听范围与回退见 [部署说明](../../../demos/docs-enhance-content/README.md)。生产验收使用公开域名，分别记录部署版本、浏览器结果和 Workers Builds 状态。

## Risks / Trade-offs

- 浏览器先注册后水合可能改变节点结构。仅挂载后显式插入工具栏，销毁时只撤销本次增强。
- CSP 禁止 data: 时交给宿主同源渲染，禁止放宽生产策略。大图和多图记录 HTML 体积、内存和导出上限。
- 私有站与公开样例存在差异。先在内部页面试点，失败按入口移除插件、样式与挂载，恢复原工具栏。不得据样例结果勾选真站任务。
