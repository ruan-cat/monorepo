## 1. 试点

- [x] [新增] packages/docs-enhance/src/markdown-it.ts - 用转义、对齐和 CRLF 表格验证原文。
- [x] [新增] packages/docs-enhance/src/remark.ts - 用 mdast 位置验证原文和动态内容跳过。
- [x] [新增] docs/reports/2026-12-19-docs-enhance.md - 核对浏览器依据和降级矩阵。

## 2. 组件包

- [x] [新增] packages/docs-enhance/src/index.ts - 挂载自主元素、语义表格、原生弹窗、导出与销毁，验证 Node 安全导入。
- [ ] [新增] packages/docs-enhance/src/style.css - 映射三套宿主变量，检查亮暗、覆盖与作用域。
- [x] [新增] packages/docs-enhance/src/ - 分离 Vue、React 生命周期与按需图形编译，验证成功和失败。
- [x] [新增] packages/docs-enhance/package.json - 构建、打包并在独立目录验证类型与可选依赖。

## 3. 真实消费者

- [x] [新增] packages/docs-enhance/tests/playgrounds.mjs - 在三站生成的 HTML 检查每一份源码、图表和控件的挂载与清理。

- [x] [新增] demos/docs-enhance-vitepress/ - 挂载 Markdown-it 和主题钩子，构建并核对多页 HTML。
- [x] [新增] demos/docs-enhance-docus/ - 构建实际 Nuxt Content 文章，核对 SSR 表格、原文与多图。
- [x] [新增] demos/docs-enhance-fumadocs/ - 使用真实 Fumadocs 输出正文，核对 HTML、静态交互入口。
- [x] [更新] pnpm-lock.yaml - 验证冻结安装及同一份打包产物供三站消费。
- [ ] [验证] demos/docs-enhance-*/ - Dot 浏览器逐站核对无 JS、窄屏、键盘、A→B→A、暗色、剪贴板与导出，附证据。

- [x] [修复] demos/docs-enhance-fumadocs/build.mjs - 验证 CRLF 原文经 HTML 解析后不丢失回车。
- [x] [修复] demos/docs-enhance-docus/app/pages/docs/[...slug].vue - 生成横向滚动容器，保留源码属性和 Vue 入口。实际触控归入浏览器验证。

## 4. 回接

- [ ] [验证] packages/vitepress-preset-config/src/theme.ts - 保留原 Mermaid 和用户钩子，确认预设接入无冲突。
- [ ] [验证] Common/site - 私有环境验证 ProseTable 状态、严格模式回退和 DiagView。
- [ ] [验证] QQ Bot Task/web - 私有环境验证静态正文换页、timeline 与 DiagView。


## 验证记录

[完整程序验证与剩余边界](../../../docs/reports/2026-12-19-docs-enhance.md#程序验证记录)。已勾选项只覆盖程序验证，真实主题、触控和私有站结果需要另附证据。
