# 设计、验收与后续交接

## 调研基线

- Common：`ruan-cat/common@8d1c444` 的 `site`，Docus 5.15.1 / Nuxt 4。表格从 `markdown-plugins/table-source.ts` 到 `app/components/content/ProseTable.vue`；Mermaid 从 `markdown-plugins/mermaid.mjs` 到 `app/components/content/ProsePre.vue`。支持图型由 beautiful-mermaid 预渲染；其它图型尝试严格模式 Mermaid。增强阶段处理 SVG 清洗与内联 marker ID。
- QQ Bot Task：`ruan-cat/qq-bot-task@bd43319` 的 `web`。表格由 `lib/table-source.ts`、`app/components/mdx.tsx`、`app/components/markdown-body.tsx` 串起。正文 loader 在 `app/routes/docs.tsx` 输出静态 HTML；Mermaid 由 `app/components/mermaid.tsx`、`mermaid-timeline.tsx` 渲染。专用 timeline 是必须保留的能力，不是用浏览器构造普通流程图即可交差。
- 两站都用 DiagView 1.2 和本地化补丁，现有入口 `app/lib/diagram-viewer.ts` 已明显重复。主题并不相同：Common 走 `--ui-*`，QQ 走 `--color-fd-*`。现站保留作为行为参考。没有把两站源码或真实文章复制进本 PR。

## 共享契约

```html
<article data-rdi-root>
  <section data-rdi-table data-rdi-source="由编译器保留的 Markdown 原文">
    <div class="rdi-actions">
      <button type="button" data-rdi-action="copy">复制表格</button>
      <button type="button" data-rdi-action="open" aria-haspopup="dialog">放大表格</button>
    </div>
    <div class="rdi-inline" tabindex="0"><table><!-- 正常 SSR 表格 --></table></div>
  </section>
</article>
```

- 每个文档正文根恰好挂载一次 `enhanceDocs(root, { labels, copy })`；返回卸载函数，不注册自定义元素，不在导入时读取全局 DOM。内容以原框架渲染，不把它整体塞进一个专用组件。
- 表格源来自编译器的原始 Markdown，而非序列化 DOM 或 innerText。无源时不要提供复制按钮。动态表格需保持旧实现、明确标 `data-rdi-live`，或不挂载原型。静态内容复制用于展示，不迁移组件状态；原表和原滚动位置不动。预览短表居中；宽表或长表从滚动起点读，保留页内链接。
- `data-rdi-diagram` 接收宿主信任的 light/dark 图片与 `data-rdi-source`。没有渲染成功时保留可读源码，不挂空工具栏。采用 data SVG 只是原型载体；生产要测 CSP 和 SVG 体积，可另行设计同源资源适配，不能直接放宽 CSP。
- 样式把 CSS 自定义属性当公开面：`--doc-ui-bg`、`--doc-ui-fg`、`--doc-ui-primary`、`--doc-ui-border`。原生 dialog 位于正文根下，进入浏览器顶层仍继承宿主变量。结构和控制状态都不依赖 Tailwind、Nuxt UI 或 Fumadocs 工具类。

## 提前评审的取舍

| 方案                            | 现在的判断                                                                                                                              |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 原生 Web Component + Shadow DOM | 可以另评估；真正的 Vue/React 都能使用自定义元素，但现站样式、SSR/升级时机和静态 DOM 桥接仍需拆分，没必要先付成本。                      |
| Vue / React 各造一个完全组件    | 各自写最快，但会继续两边分别修 Esc、动画、剪贴板和主题；正是本次想避免的问题。                                                          |
| 原样抽出 patched DiagView       | 可作为第一批生产适配的兼容路径，优先保留 PNG/图片复制、节点搜索等功能；缺点是引入全局初始化、样式和上游补丁，不能在原型里假称全量迁移。 |
| 本草案的轻量查看器              | 明确验证共享按钮、视觉和 DOM 契约。若视觉/体验不够，应替换查看器内核，不需要改丢已验证的表格交互、宿主编译和主题契约。                  |

## 验收矩阵

| 场景    | 原型实际覆盖                                                                                 | 推向现站前的门槛                                                                                                                                    |
| ------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| SSR     | Vue 与 React 没加载客户端脚本前就有语义表格与 Mermaid 图片；React 正文用静态 HTML            | 对两站真实 Markdown 验收静态正文、所有锚点与客户端路由；既有 e2e 保持通过                                                                           |
| 表格    | 精确 Markdown 剪贴板、短表居中、桌面长宽表起点可读、锚点、ID/headers 独立                    | 两个站的窄屏真实表格、键盘焦点、剪贴板拒绝/恢复、快捷键和 WebKit；Vue 动态单元格继续用旧入口                                                        |
| 弹框    | 进入与退出动画、减少动态效果、Esc 与焦点恢复、主题色、卸载                                   | A→B→A 真站路由、两个表格交错、弹框打开时导航；确认全屏搜索不会抢焦点                                                                                |
| Mermaid | 同一源码由 beautiful-mermaid 实际排版；缩放/重置、亮暗画布、复制源码、复制 PNG、下载 PNG/SVG | 同站多图、不同类型、两站原有 timeline/fallback、不安全链接回归、CSP、可见文字；保住现有节点搜寻、拖拽/快捷键和导出选项，不用本草案直接替换 DiagView |

未承诺原型覆盖 DiagView 的节点搜索、拖拽、触摸缩放、旋转、分享、增强对比、WebP/JPEG/PDF 或复杂交互 SVG。示例中的负向 timeline 只验证回退正文仍可见，不证明任一生产 timeline 渲染路径。未跑整仓 CI、两站的真实构建与部署，也未测试 Safari/Firefox。

## 建议的下一次任务

1. 先在 Common 的一篇真实文档（开发环境、两个 Markdown 表格）验证静态适配和 CSS 令牌；动态 Vue 表格保留原路径。迁移期间允许按文章回退。
2. 用 QQ 已有 `web/tests/visual.md` 通过真实 Fumadocs 静态 MDX 管道重复验证，确保正文不被重新水合、timeline
   仍然走服务端。用同一份控制器版本验证两个站。
3. Mermaid 首批生产接入先共享令牌、工具栏与装载界面，保留既有查看器。若要换掉它，列出老按钮到新按钮的行为清单，逐项用两站原浏览器测试通过后再移除补丁。
4. 决定包边界时，优先保留无框架依赖的核心、纯 CSS 入口、两个薄适配示例。锁住 SSR 可导入、消费者 CSS、清理语义，等两站成功再讨论发包、Node 目标和 Changesets。此 PR 不做这些决定。
