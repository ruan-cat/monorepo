## 1. 试点

- [x] [新增] packages/docs-enhance/src/markdown-it.ts - 用转义、对齐和 CRLF 表格验证原文。
- [x] [新增] packages/docs-enhance/src/remark.ts - 用 mdast 位置验证原文和动态内容跳过。
- [x] [新增] docs/reports/2026-12-19-docs-enhance.md - 核对浏览器依据和降级矩阵。

## 2. 组件包

- [x] [新增] packages/docs-enhance/src/index.ts - 挂载自主元素、语义表格、原生弹窗、导出与销毁，验证 Node 安全导入。
- [x] [新增] packages/docs-enhance/src/style.css - 映射三套宿主变量，检查亮暗、覆盖与作用域。
- [x] [新增] packages/docs-enhance/src/ - 分离 Vue、React 生命周期与按需图形编译，验证成功和失败。
- [x] [新增] packages/docs-enhance/package.json - 构建、打包并在独立目录验证类型与可选依赖。

## 3. 真实消费者

- [x] [新增] packages/docs-enhance/tests/playgrounds.mjs - 在三站生成的 HTML 检查每一份源码、图表和控件的挂载与清理。

- [x] [新增] demos/docs-enhance-vitepress/ - 挂载 Markdown-it 和主题钩子，构建并核对多页 HTML。
- [x] [新增] demos/docs-enhance-docus/ - 构建实际 Nuxt Content 文章，核对 SSR 表格、原文与多图。
- [x] [新增] demos/docs-enhance-fumadocs/ - 使用真实 Fumadocs 输出正文，核对 HTML、静态交互入口。
- [x] [更新] pnpm-lock.yaml - 验证冻结安装及同一份打包产物供三站消费。
- [x] [验证] demos/docs-enhance-*/ - 按下方 [真实浏览器验收](#真实浏览器验收) 逐站核对无 JS、窄屏、键盘、A→B→A、明暗主题、剪贴板与导出，附 Dot 截图和复验记录。

- [x] [修复] demos/docs-enhance-fumadocs/build.mjs - 验证 CRLF 原文经 HTML 解析后不丢失回车。
- [x] [修复] demos/docs-enhance-docus/app/pages/docs/[...slug].vue - 生成横向滚动容器，保留源码属性和 Vue 入口。实际触控归入浏览器验证。

### Dot 首轮发现（c4f95e7）

- [x] [修复] packages/docs-enhance/src/diagram.ts - 拒绝零尺寸 SVG，保留中文 ID 失败围栏，与中文标签有效图对照，验证两种编译入口。
- [x] [修复] packages/docs-enhance/src/style.css - 提高 Docus 默认链接和焦点对比度，VitePress 单元格应响应显式边框色。
- [x] [修复] demos/docs-enhance-fumadocs/client.mjs - 整页换页和历史返回保持当前标签页主题，存储不可用时允许当页切换。

### Dot 第二轮发现（43f002b）

- [x] [修复] packages/docs-enhance/src/enhance.mjs - 避免模态框内 Ctrl/Cmd+K 叠加 Docus 搜索，关闭后恢复。
- [x] [修复] packages/docs-enhance/src/style.css - 单独核对预览表格中链接自身的键盘焦点轮廓。
- [x] [修复] packages/docs-enhance/src/diagram.ts - 明暗时序图消息文字提高对比度，检查导出的颜色。

## 4. Workers 生产验证

- [x] [修复] .github/workflows/ci.yaml - 保留原有测试范围，用 tests 专用配置避免加载无关项目。
- [x] [新增] demos/docs-enhance-docus/wrangler.toml - 独立域名，检查根入口、站点 URL 和预渲染产物。
- [x] [新增] demos/docs-enhance-fumadocs/wrangler.toml - 验证静态页面和相对链接。
- [x] [新增] demos/docs-enhance-vitepress/wrangler.toml - 验证默认主题资源和深链接。
- [x] [验证] demos/docs-enhance-content/README.md - 从 dev 部署同一版本，在三个生产域名复跑 Dot 浏览器矩阵，记录证据。
- [x] [配置] demos/docs-enhance-*/wrangler.toml - Workers Builds 绑定 dev，按共享源和各站路径触发，核对云端配置与构建。

- [x] [修复] packages/docs-enhance/src/style.css - Docus 生产正文静态表格链接须达到 4.5:1，保留显式主色和键盘焦点，复测普通正文与弹窗。

- [x] [修复] demos/docs-enhance-docus/app/pages/docs/[...slug].vue - 首屏 HTML 保留静态主题标记，禁用 JS 时正文静态表格链接同样可辨；在三页产物中检查标记。

[生产部署与三轮公网验收记录](../../../docs/reports/2026-12-20-docs-enhance-production.md) 包含三个入口、版本及浏览器限制。Docus 禁用脚本时站头搜索仍不可用，正文增强验收不包含宿主搜索的无脚本实现。

## 5. 原站交互对照（用户验收退回）

此前的检查只证明简化版能运行。下列各项以两站实际页面、原有用例和用户截图为基准，不能用原型通过记录代替。

- [x] [修复] packages/docs-enhance/src/index.ts - 对照两站恢复表格图文按钮、按钮内成功与失败反馈、全屏关闭图标及间距。
- [x] [修复] packages/docs-enhance/src/enhance.mjs - 恢复中文 DiagView 浮动工具栏、点击与键盘进入、查看源码及复制，保留 SSR 和释放行为。
- [x] [验证] packages/docs-enhance/tests/browser-parity.mjs - 移植原站用例，在 Dot 对任务分支三站逐一实测表格图标尺寸、预览和查看器各项功能。
- [x] [验证] demos/docs-enhance-*/ - 部署后用 Dot 对比三站生产的原图、实际交互与两个来源站的基准，分别记录差异。

- [x] [修复] packages/docs-enhance/src/diagram.ts - 编译时移除外链字体导入，限定 SVG 调色板作用域；验证清洗后文字、箭头、边线与 PNG 可见。
- [x] [修复] packages/docs-enhance/src/enhance.mjs - DiagView 弹窗也隔离宿主搜索，验证 VitePress 短表右缘与工具栏对齐，跨页逐图激活懒加载。

- [x] [修复] demos/docs-enhance-vitepress/.vitepress/theme/index.ts - 查看器关闭回退同路径历史时，保留原图面节点和键盘焦点。验证稳定后焦点而非仅关闭瞬时。

- [x] [修复] demos/docs-enhance-vitepress/.vitepress/theme/index.ts - 先点击右侧目录锚点再 Enter／Esc，确保锚点不变、图面节点与焦点保留，真实换页与分享仍可用。

- [x] [修复] packages/docs-enhance/src/style.css - 恢复来源站浅色图标混色，验证三枚图标和图表连线实际可辨，无描边滤镜。另测 390px 图面和查看器箭杆，导出 PNG 也必须有完整连线。

[原站交互对照、各版证据与限制](../../../docs/reports/2026-12-20-docs-enhance-parity.md)。旧版图片弹窗的通过记录不能代替这一节。

- [x] [修复] 表格工具栏在宿主滚动区内恢复焦点时，焦点框四边完整，不遮挡相邻按钮与表头。三站检查点击放大后 Esc 返回的按钮位置、尺寸、焦点可见性及截图。

- [x] [回归] [Vitest 视觉测试](../../../packages/docs-enhance/tests/visual/playgrounds.test.ts) 与 [GitHub Actions](../../../.github/workflows/docs-enhance-visual.yml) 只使用当前提交的三个站点产物。覆盖亮暗和宽窄视口、两种关闭路径、焦点框四边像素、图标、Mermaid 工具栏及完整桌面交互。回放旧版外描边、透明描边与缺失 SVG 时应失败，保留截图供复核。

## 6. 回接

- [ ] [验证] packages/vitepress-preset-config/src/theme.ts - 保留原 Mermaid 和用户钩子，确认预设接入无冲突。
- [ ] [验证] Common/site - 私有环境验证 ProseTable 状态、严格模式回退和 DiagView。
- [ ] [验证] QQ Bot Task/web - 私有环境验证静态正文换页、timeline 与 DiagView。

## 真实浏览器验收

只使用同一提交的三站构建产物。先记录提交、浏览器版本、视口、页面路径、控制台错误和水合警告。每站在亮色、暗色下分别截取正文、表格全屏、Mermaid 查看器三个状态，桌面共 18 张原图。另在 390px 宽度复查长表、工具栏和查看器，保留窄屏证据。按站点、主题、状态、视口归档，附可重开的审核入口。

| 站点      | 基础文章    | 压力文章    | 换页文章         | 结果              |
| --------- | ----------- | ----------- | ---------------- | ----------------- |
| Docus     | /docs       | /docs/cases | /docs/navigation | Chromium 145 通过 |
| Fumadocs  | /index.html | /cases.html | /navigation.html | Chromium 145 通过 |
| VitePress | /           | /cases      | /navigation      | Chromium 145 通过 |

1. 自宿主切换主题，比较正文控件、弹窗、图形和导出文件。检查背景、前景、品牌色、边框的计算值与缺失回退。区分预渲染双色图与任意品牌色。
2. 逐页核对 1、6、2 张表及 1、2、1 张成功图形。复制原文与源文件核对，实际读取 PNG 剪贴板并检查 PNG、SVG 下载及对应主题。时间线失败时应保留源码。
3. 检查短表居中、长宽表滚动起点、键盘与 Esc 焦点恢复、缩放和重置、减少动态效果。禁用脚本后验证正文。区分整页跳转与软导航，往返后不应重复绑定或残留弹窗。
4. 优先由 Dot 内置 Astra 子代理独立审图和复测，按实际可用性记录。每个缺陷附最短复现、修复前后提交和同条件对照图。修复后在 Dot 重跑受影响场景和三站基础回归。缺失证据保留未勾选。

## 验证记录

[完整程序验证与剩余边界](../../../docs/reports/2026-12-19-docs-enhance.md#程序验证记录)。[Dot 三轮实拍与测量](../../../docs/reports/2026-12-20-docs-enhance-browser.md) 覆盖公开样例。真实接入方仍需各自验证。
