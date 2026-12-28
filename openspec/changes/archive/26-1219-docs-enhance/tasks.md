## 当前进度（2026-12-29）

本阶段完成 62/62 项。组件库、VitePress 预设回接、四站视觉回归、npm 发布及 [两个私有站点回接](#私有站点) 均已完成。[状态图兼容性](#状态图布局兼容性) 修复已随 0.2.1 发布，并在 QQ Bot Task 生产站通过复验。Common 已合入 `dev` 并通过合后检查，尚未部署。本变更于 2026-12-29 归档，增量规格随工件保留，未同步到正式规格。

**分支交接**　发布后两分支先对齐至 `38cfdd49`，再将四笔维护提交线性同步至 `3a3a6601`，[Release](https://github.com/ruan-cat/monorepo/actions/runs/52002058299) 确认无需重复发包。交接时 `main` 仍在 `3a3a6601`，`dev` 新增一笔事故文档 `2defb6b8`，[CI](https://github.com/ruan-cat/monorepo/actions/runs/52002350714) 通过。此处为时间点记录，续接时重新核对远端。

- [x] [发布] packages/docs-enhance/package.json - 手动首发 0.1.0 后，已通过 Changesets 和 GitHub Actions OIDC 发布 [0.2.0](https://www.npmjs.com/package/@ruan-cat/docs-enhance/v/0.2.0)。[发布 PR #180](https://github.com/ruan-cat/monorepo/pull/180) 经 rebase 合入后，[发布工作流](https://github.com/ruan-cat/monorepo/actions/runs/51962626965) 发布 [0.2.1](https://www.npmjs.com/package/@ruan-cat/docs-enhance/v/0.2.1)。
- [x] [发布] packages/vitepress-preset-config/package.json - 首轮发布 [3.3.0](https://www.npmjs.com/package/@ruan-cat/vitepress-preset-config/v/3.3.0)，实际 tarball 中对增强包的依赖为 `^0.2.0`。联动补丁 [3.3.1](https://www.npmjs.com/package/@ruan-cat/vitepress-preset-config/v/3.3.1) 依赖 `^0.2.1`。两个补丁的 npm latest、tarball SHA-512、来源证明及 Git 标签均已核验，发布提交为 `70d1394d`。

[发布 PR #176](https://github.com/ruan-cat/monorepo/pull/176) 通过 rebase 合入 `059868a0`。[发布工作流](https://github.com/ruan-cat/monorepo/actions/runs/50732397354) 成功，已核对两包的 npm latest、下载产物 SHA-512 和 Git 标签。[发布后四站回归](https://github.com/ruan-cat/monorepo/actions/runs/50732837496) 通过组件单测 9/9、预设测试 14/14、浏览器用例 17/17。以上结果不覆盖私有站。

## 1. 试点

- [x] [新增] packages/docs-enhance/src/markdown-it.ts - 用转义、对齐和 CRLF 表格验证原文。
- [x] [新增] packages/docs-enhance/src/remark.ts - 用 mdast 位置验证原文和动态内容跳过。
- [x] [新增] docs/reports/26-1219-docs-enhance.md - 核对浏览器依据和降级矩阵。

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

[生产部署与三轮公网验收记录](../../../../docs/reports/26-1220-docs-enhance-production.md) 包含三个入口、版本及浏览器限制。Docus 禁用脚本时站头搜索仍不可用，正文增强验收不包含宿主搜索的无脚本实现。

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

[原站交互对照、各版证据与限制](../../../../docs/reports/26-1220-docs-enhance-parity.md)。旧版图片弹窗的通过记录不能代替这一节。

- [x] [修复] 表格工具栏在宿主滚动区内恢复焦点时，焦点框四边完整，不遮挡相邻按钮与表头。三站检查点击放大后 Esc 返回的按钮位置、尺寸、焦点可见性及截图。

- [x] [回归] [Vitest 视觉测试](../../../../packages/docs-enhance/tests/visual/playgrounds.test.ts) 与 [GitHub Actions](../../../../.github/workflows/docs-enhance-visual.yml) 只使用当前提交的三个站点产物。覆盖亮暗和宽窄视口、两种关闭路径、焦点框四边像素、图标、Mermaid 工具栏及完整桌面交互。回放旧版外描边、透明描边与缺失 SVG 时应失败，保留截图供复核。

## 6. 回接

### 当前执行约定

试点已结束。PR #170–175 均已合入，原试点分支已退役，保留根包 4.1.0 的历史基线。后续在 `dev` 上迭代，先核对远端和共享工作区，保持线性历史。沿用本 change，变更要求时同步更新本清单、设计与对应场景。以后续用户明确指令为准。

按可独立验收的文件分工，优先委托 Grok Build 实施，主代理复核差异与交付。重型构建与浏览器验证优先放在 Dot 云电脑或 Codex Cloud，生产页面用 Dot 浏览器，优先 Terra 执行、Astra 独立审图。只回传版本、结论、失败步骤和证据入口，完整日志与截图留在产物中。先验证候选，再核对 dev CI、Workers 和实际 HTTPS 页面。分别记录脚本和视觉结果，避免把三站演示通过当成预设站或私有站已回接。

### VitePress 预设

- [x] [接入] packages/vitepress-preset-config/src/config.mts - 组合 Markdown 插件与用户回调，支持旧渲染、禁用及静态表格增强。
- [x] [展示] packages/vitepress-preset-config/src/docs/features/mermaid.md - 保留原示例和旧链接，增加中文查看器与旧语法回退实测。
- [x] [展示] packages/vitepress-preset-config/src/docs/features/markdown-table.md - 展示复制、全屏、宽表与动态内容边界。
- [x] [回归] packages/vitepress-preset-config/src/docs/tests/docs-enhance.test.ts - 检查渲染唯一性、回退、表格原文与用户覆盖。
- [x] [回归] packages/vitepress-preset-config/src/docs/tests/theme-enhance.test.ts - 验证应用注册、Teek 初始化、路由钩子、同页焦点和换文清理。路径别名用例修复前失败，修复后包测试 14/14。
- [x] [验证] packages/vitepress-preset-config/src/theme.ts - 保留原 Mermaid 和用户钩子，确认预设接入无冲突。
- [x] [验证] packages/vitepress-preset-config/wrangler.toml - 核对 dev 构建并由 Dot 在预设站生产域名复验两页，检查节点身份及关闭后的焦点。
- [x] [修复] packages/utils/package.json - 工具包文档相对导入预设源码，单独构建时也需解析和构建 docs-enhance。核对 Turbo 依赖图与独立 Workers 构建。

### 第四站持续视觉回归

- [x] [回归] packages/docs-enhance/tests/visual/preset.test.ts - 真实 Teek 预设站检查带后缀与无后缀路由、同文锚点、Esc 稳定还焦、新旧 Mermaid 唯一渲染及表格换页。
- [x] [集成] .github/workflows/docs-enhance-visual.yml - 构建同一提交的预设站并保留三站原用例，核验 dev 实际运行及四站证据。
- [x] [验证] packages/docs-enhance/docs/testing.md - 同步复跑命令，记录 Dot 候选、故障注入和云端执行结果。

Dot 候选 `VP-CI-03-evidence.zip`：Linux 四组 4/4。恢复旧路径比较、移除旧时间线回退、移除第二张增强画布时分别失败。先逐图滚入触发延迟初始化，再对齐 Teek 目录锚点。在进入页面和打开图前分别记录 URL，退出后比较完整地址与原节点身份。

提交 `a5387301` 的 [dev 四站工作流](https://github.com/ruan-cat/monorepo/actions/runs/50639645604) 已通过。组件单测 9/9、预设测试 14/14、浏览器用例 17/17（原 13 项和预设 4 项）。[截图附件](https://github.com/ruan-cat/monorepo/actions/runs/50639645604/artifacts/17371039537) 保留 7 天，134 张中预设占 40 张。后续查看最新运行的 `preset-*` 原图与 Vitest 日志，`parity.json` 仅覆盖原三站脚本。

### 私有站点

- [x] [验证] Common/site - 用 npm 正式包回接 Docus，对照原站测试验证 ProseTable 状态、严格模式回退和 DiagView。
  - 2026-12-29，Common PR #27 接入正式包 0.2.1。GitHub 通过 Rebase and merge 将 `1e949774` 合入 `dev`，生成单父提交 `1e85889f`。核对 12 个文件的增删、内容及模式均一致。合后格式检查（运行 `52369257442`）和文档站测试（运行 `52369257422`）全部通过。
  - 由组件库生成明暗预览、提取表格原文并管理查看器。保留 ProseTable 原节点、Nuxt 源码和 Mermaid 严格模式回退。9 个单测通过，覆盖嵌套表格和不支持图型保留原文。Linux 视觉测试 6 个文件 24 项全部通过，含原节点、还焦、多图隔离、中文菜单、明暗主题和窄屏。
  - Dot 对照原站的一张表和两张图，验证表格放大和关闭时保留原节点、Esc 还焦、中文查看器缩放、原文复制和 PNG 导出。浏览器以 `strict` 渲染 `timeline`，未知图型触发 `UnknownDiagramError` 后保留源码。
  - Dot 对照 `95c43adf` 与 `1e949774`，完成 6 次冷生产构建及 72 个浏览器页面样本。三组进程树 CPU 配对变化中位数为 −0.31%。两版 Fuse 索引输入完全一致，双语预热复测未复现稳定退化。首次加载的文档数据压缩响应体增加约 168 KiB，冷首搜耗时差异方向不一致。以上测量不含线上 Worker 请求 CPU。
- [x] [验证] QQ Bot Task/web - 用 npm 正式包回接 Fumadocs，对照原站测试验证静态 MDX 换页、SSR、timeline 与 DiagView。
  - 最终接入版本为 0.2.1，消费端 `main` 停在 `49dc6a9d`。已核验依赖清单与锁文件、[SSR 4/4 和浏览器 14/14](https://github.com/ruan-cat/qq-bot-task/actions/runs/51964859289)、[Worker 构建](https://github.com/ruan-cat/qq-bot-task/runs/160666292310)。原始样本的生产复验见 [状态图布局兼容性](#状态图布局兼容性)，早期 0.2.0 的源码回退记录仅作对照。
  - GitHub Actions 的 Linux 视觉测试在 `c756a59` 通过（运行 `51908339859`）。Esc 还焦后先检查焦点归属，再等待布局稳定并取样，避免将视口外的坐标传给截图工具。
  - Windows 独立站接入 `@ruan-cat/docs-enhance@0.2.0`。保留静态 MDX 和时间线解析，表格与图表统一挂载和清理。目录标题在服务端转成可序列化的 HTML，修复 TS2322，`pnpm run types:check` 通过。
  - 原站合成基线 9/9。接入后在站点的 web 目录运行 `node --test tests/mermaid.test.mjs` 通过 4/4，`pnpm run test:visual` 通过 10/10，覆盖换页与后退、查看器单例、Esc 还焦及表格焦点框四边像素。设置 `QQ_VISUAL_DIR` 可保留截图。
  - Windows 本机 Chromium 抽验 4 篇历史文章，覆盖桌面、触屏窄屏与亮暗主题，16 组均无页面横向溢出，20 次弹窗操作均能关闭并还焦。一个 `stateDiagram-v2` 样本在新旧渲染器均触发 `Invalid hitboxes`，实测完整保留源码，不计为已渲染图。私有样本与截图不入公共仓库。验收范围为组件接入，不含 Worker 部署。

### 状态图布局兼容性

- [x] [调研] design.md - [记录上游证据、最小复现和参数对照](./design.md#状态图布局兼容性调研2026-12-26)。已在隔离进程验证候选参数，未修改已发布包或消费者。
- [x] [测试] packages/docs-enhance/tests/core.test.ts - 旧版 Markdown-it 未生成图卡，remark 保留代码块。修复后验证 4 个节点、2 条有向边、独立起点、转移标签、原文、方向与嵌套状态。`state-retry.test.ts` 验证配色、重试次数及错误回退。
- [x] [修复] packages/docs-enhance/src/diagram.ts - 仅对已知状态图布局异常用 `nodeSpacing: 12` 重试一次，保持主题成对、原有 SVG 校验与源码回退。
- [x] [验证] packages/docs-enhance - 独立临时项目安装本地 tarball，remark 与 Markdown-it 均通过合成图及原故障样本（8 个节点、5 条有向边）的双色输出检查。
  - QQ Bot Task 通过 npm 精确安装 0.2.1。升级后历史文章由 3 张图与 1 个源码回退恢复为 4 张图。Dot 生产复验 `QQ-STATE-021-9096B83` 确认状态图有 3 个独立起点、8 个节点、5 条转移，搜索、Esc 还焦、源码复制与 PNG 下载通过。独立 Chromium 桌面、窄屏各测亮暗主题，4/4 通过。最终消费端 CI 通过 SSR 4/4、浏览器 14/14。
  - `f471fc9e` 修复共享渲染，`52414d00` 加入三站共用样例和浏览器断言。[四站 CI](https://github.com/ruan-cat/monorepo/actions/runs/51954371835) 通过组件库单测 17/17、预设 14/14、浏览器 17/17。三站状态图检查覆盖桌面与窄屏、明暗、节点与标签重叠、箭头引用、搜索 B、复制源码和 PNG 下载。第四站复验原有预设行为。

  - 2026-12-26，Dot 任务 `STATE-52414D` 在三个生产演示站验证真实 SVG 3/3、亮暗视觉 6/6、中文查看器搜索 B 3/3。VitePress 复制源码 50 字符逐字一致，导出 PNG 820 × 880。独立 Chromium 在桌面亮色与窄屏暗色补验三站 6/6。

### VitePress 首次关闭查看器还焦

- [x] [测试] packages/docs-enhance/tests/visual/playgrounds.test.ts - 六个用例分别新开无锚点的 `/cases`，覆盖流程图和双起点状态图的 SVG 点击、画布 Enter 和工具栏全屏。旧构建 6/6 丢失原触发节点，修复后 6/6 保持节点身份、焦点和地址。等待历史退栈后再验证，不能只检查画布数量。
- [x] [修复] demos/docs-enhance-vitepress/.vitepress/theme/index.ts - 比较页面键时统一无后缀路径、`.html` 和目录首页，保留查询参数与原有焦点判断。
- [x] [文档] packages/docs-enhance/docs/frameworks.md - 同步示例，解释 VitePress 历史回退与同页判断。
  - 2026-12-26，测试 `a42a4cee`、修复 `219ad56f`。[四站回归](https://github.com/ruan-cat/monorepo/actions/runs/51958635251) 与本地浏览器均通过 23/23。[VitePress Worker](https://github.com/ruan-cat/monorepo/runs/160646642044) 构建成功后，Dot 任务 `VP-FOCUS-219AD56` 在 [生产页](https://docs-enhance-vitepress.ruan-cat.com/cases) 首次关闭 6/6 通过。退栈后 1060–1200 ms，原画布仍连接，焦点回到各自的原触发节点，URL 未变。搜索 B、锚点和跨页往返各通过 1/1。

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

### 预设回接

- 基线 `7cc4f1c5`。旧版 Mermaid 由客户端 Vue 组件渲染，已有源码、缩放、全屏和 SVG 下载。旧站无逐表增强，已有 Popper 和水合异常，复验区分新增错误与历史错误。
- Dot 候选 01 通过 52/60。打开首图再按 Esc，稳定后焦点落在 BODY。追踪确认页面地址无扩展名，VitePress 守卫收到带 `.html` 的路径，原节点因误判换页被替换。比较时规范化扩展名及目录首页，保留源站与查询参数，继续执行已有守卫。

- Dot 候选 02（附件 `VP-RDI-CAND-02.zip`）在 Linux 通过预设 Vitest 14/14、Chromium 60/60，Astra High 独立焦点复验 14/14 并审图。同页退出保留原节点，换页与锚点正常，未新增告警。常规类型检查通过，额外严格检查仍有既有 `src/config/teek.ts` 的 `TkMessage` 隐式 any。

- 生产 `b5d8ce25`（附件 `VP-RDI-PROD-B5D8CE25.zip`）。Dot Terra High 在 [Mermaid](https://vitepress-preset.ruan-cat.com/features/mermaid) 与 [Markdown 表格](https://vitepress-preset.ruan-cat.com/features/markdown-table) 通过 56/56，390px 触屏补测 6/6。两张增强图、一张旧时间线，三表仅两张允许全屏。锚点退出保留原节点，勾选状态和四边焦点框正常。Astra High 审图，首次独立加载有两组超时，Terra 同条件通过。
- `b5d8ce25` 的预设站构建成功，但工具包独立构建报 `Cannot find package '@ruan-cat/docs-enhance'`。提交 `642c7eff` 给工具包补上文档开发依赖后，Turbo 依赖图包含增强包构建，工具包与预设站在内的 10 个 Workers Builds 全部通过。[常规 CI](https://github.com/ruan-cat/monorepo/actions/runs/50630666513) 与 [三个演示站视觉回归](https://github.com/ruan-cat/monorepo/actions/runs/50630666519) 通过，后者为单测 9/9 和视觉用例 13/13。

- Dot 附件 `VP-RDI-PROD-642C.zip`。Astra High 独立复验 1440px 暗色、390px 亮色共 4/4，图面与表格均还焦。首次两组卡在 Mermaid 页的 DOMContentLoaded，尚未开始交互断言。复跑约 8.6 秒已完成 Esc 还焦时该事件仍未触发。后续记录页面加载与控件可操作两个时间点，保留加载延迟问题。

### 三个演示站

[完整程序验证与剩余边界](../../../../docs/reports/26-1219-docs-enhance.md#程序验证记录)。[Dot 三轮实拍与测量](../../../../docs/reports/26-1220-docs-enhance-browser.md) 覆盖公开样例。真实接入方仍需各自验证。
