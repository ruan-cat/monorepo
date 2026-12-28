## Context

[原型差异](../../../../demos/docs-interaction-prototype/DESIGN.md) 与 [浏览器能力调研](../../../../docs/reports/26-1219-docs-enhance.md)。Fumadocs 的静态正文没有 JSX 事件，Vue 表格可能管理有状态单元格。VitePress 预设已有 Mermaid 组件。

## Goals / Non-Goals

同一发布包，三个私有消费者。近期先能从普通文章编译出有用的 SSR 结果，再在真实 Common、QQ Bot Task 逐站回接。长期支持 Docus 二次封装。首版不重写布局引擎、不要求统一查看器、不改生产站。

## Decisions

1. 参照 Floating UI 将浏览器逻辑与框架生命周期分开。根入口安全导入，/vue 与 /react 只引入本框架。原生自定义元素只拥有控件，正文保留 Light DOM，原生 dialog 放在正文作用域内。按根幂等安装与清理，路由变动由适配器刷新。
2. 参照 Shiki 分开 Markdown-it 与 remark。源码从位置切片，保留换行和转义，不能获取时隐藏复制。只预览明确静态且没有活动控件的表格。编译器生成可信图，无法渲染保留围栏。宿主能继续提供图片与 DiagView，保留 Docus 严格回退与 QQ timeline。提取工具栏与导出时避免内联任意 SVG。
3. VitePress 仅通过 markdown.config 内的 md.use 和主题生命周期接入，禁止 withDocsEnhance(config) 嵌套，也不覆盖已有 fence、路由和应用钩子。渲染插件按需启用，避免双重渲染。
4. 显式组件变量优先，宿主适配器选择 --ui-_、--color-fd-_、--vp-c-*，缺失时使用本地亮暗回退。图片本身不继承父 CSS，预渲染双色与任意品牌换色分开验收。
5. 同一份合成文章由三个真框架消费。无 JS 先查 HTML，程序检查通过再在 Dot 做浏览器矩阵。对打包 tarball 单独安装，确保无 monorepo 隐式依赖。

## 状态图布局兼容性调研（2026-12-26）

在 [renderDiagram](../../../../packages/docs-enhance/src/diagram.ts) 处理布局异常。remark 和 Markdown-it 都调用它，在宿主生成 HTML、挂载 DiagView 之前即可复现。QQ Bot Task 仍负责静态正文的复制交互和专有时间线，无需为状态图分叉渲染器。

以下为可公开复现的输入。用 `beautiful-mermaid@1.1.3` 的 `renderMermaidSVG` 直接渲染即可触发。使用文本围栏，避免阅读本文时重现渲染错误。

```text
stateDiagram-v2
[*] --> A: abc
[*] --> B: 测试标签测试标签
```

| 单变量实验                      | 合成图和原故障图的结果                                                                                                                                                                   |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 默认布局，elkjs 0.11.1          | 两者均抛出 `Invalid hitboxes for scanline constraint calculation`。仅增加无标签的起点数量未复现                                                                                          |
| 只在隔离进程替换为 elkjs 0.12.2 | 同样失败。该版本超出 [1.1.3 声明的依赖范围](https://registry.npmjs.org/beautiful-mermaid/1.1.3)，不覆盖锁文件                                                                            |
| 改用横向 LR 或 RL               | 能出图，但改变作者布局意图，不自动改写方向                                                                                                                                               |
| 仅将内部后压缩策略改成 NONE     | 默认方向可渲染，提示布局压缩阶段参与触发。此选项未公开，不修改依赖源码                                                                                                                   |
| 只传公开参数 `nodeSpacing`      | 28、24、16、15、14 均失败，13、12、8、4 均成功。12、8、4 在两个样本的亮暗 SVG 中均保留节点 ID、有向边、箭头及标签，Chromium 未测到节点间、边标签间或标签与节点间的包围盒重叠，文字未越界 |

[类型注释](https://github.com/lukilabs/beautiful-mermaid/blob/65f4e0ab8c289e9691a9e5bc4f9eac7108cf449b/src/types.ts#L154-L155) 写的是 24，[实际默认值](https://github.com/lukilabs/beautiful-mermaid/blob/65f4e0ab8c289e9691a9e5bc4f9eac7108cf449b/src/layout-engine.ts#L45) 为 28。上游 [elkjs #396](https://github.com/kieler/elkjs/issues/396) 报错相同，但其嵌套布局使用 EDGE_LENGTH，本例使用 [LEFT_RIGHT_CONSTRAINT_LOCKING](https://github.com/lukilabs/beautiful-mermaid/blob/65f4e0ab8c289e9691a9e5bc4f9eac7108cf449b/src/layout-engine.ts#L210)。尚未找到明确覆盖本例的已发布修复。

**实现策略**　仅当识别为 `stateDiagram-v2` 且首次渲染任一主题抛出上述特定布局错误时，保持源码不变，用 `nodeSpacing: 12` 将亮暗两套图一起重试一次。12 是本轮通过浏览器几何检查的三个候选值中间距最大的一个，不能推断所有图都适用。成功路径不加参数；其他错误、无效尺寸或重试失败沿用原回退链。上游修复后用同一组用例复验，再决定移除重试。

## VitePress 预设回接

预设直接依赖工作区的 docs-enhance 与构建所需的 beautiful-mermaid。保留原有 Mermaid Vue 组件，在 Markdown-it 中先安装旧围栏处理器，再由新插件捕获支持的图。新插件无法渲染时才委托旧处理器。普通代码围栏继续交给原链路。独立配置表格与 Mermaid，保留用户最后注册或完全接管的能力。主题端在正文就绪后挂载，切页释放，同页关闭查看器时避免重建焦点目标。保留 Teek、已有应用和路由回调。

验证对象为预设站本身的两个功能页，另保留旧地址。预设 3.3.0 的 npm 产物已将工作区依赖转换为 `@ruan-cat/docs-enhance@^0.2.0`。私有站回接时使用正式包验证跨仓消费，发布证据见 [当前进度](./tasks.md)。

第四站在现有视觉工作流中构建预设包自己的文档产物，用本地 HTTP 服务验证两个功能页。三站专用脚本仍接收三个参数。预设站等待实际控件就绪，区分页面加载延迟与交互失败。检查历史回退后节点身份、焦点和 URL，避免新节点恰好获得焦点造成误判。

### VitePress 首次关闭查看器时保留原节点

用户直达无后缀的 `/cases` 时，演示主题原先缓存了原始路径。DiagView 关闭时退掉临时历史记录，VitePress 1.6.4 在 `popstate` 中调用 `normalizeHref`，按默认配置将 `/cases.html` 传给 `onBeforePageLoad`。守卫误判为换页，原画布短暂还焦后即被替换，焦点落回 `BODY`。

演示主题与包内接入示例沿用预设的比较规则，仅对页面键归一化末尾的 `.html`、`index` 和 `index.html`，保留来源和查询参数。仍要求原正文节点连接且焦点处于图表或查看器内。保持真实换页、锚点恢复及原钩子清理逻辑，不强制改写 URL，也不将焦点转交给新创建的同名节点。

## 原站能力恢复

按 Common 的 ProseTable、ProsePre 与 QQ 的静态正文接入和双方共享的 DiagView 1.2 中文补丁建立验收基准。原先将完整查看器推迟到私有站回接阶段，导致演示站只验收了图片缩放和下载。现改为包内动态加载相同的查看器与 Panzoom，正式构建包含中文补丁。SSR 仍交付图片；客户端严格清洗后只增强自有节点，保留源码复制和故障降级。测试同时覆盖可见图标、控件位置和可执行操作。

## 生产交付

复用已有文档站的静态 Worker、自定义域名、dev 生产分支和关闭预览的约定。各站仅上传自己的输出目录。依次构建核心与目标站点，避免共享文章变化被站点缓存忽略。构建命令、监听范围与回退见 [部署说明](../../../../demos/docs-enhance-content/README.md)。生产验收使用公开域名，分别记录部署版本、浏览器结果和 Workers Builds 状态。

## Risks / Trade-offs

- 浏览器先注册后水合可能改变节点结构。仅挂载后显式插入工具栏，销毁时只撤销本次增强。
- CSP 禁止 data: 时交给宿主同源渲染，禁止放宽生产策略。大图和多图记录 HTML 体积、内存和导出上限。
- 私有站与公开样例存在差异。先在内部页面试点，失败按入口移除插件、样式与挂载，恢复原工具栏。不得据样例结果勾选真站任务。
