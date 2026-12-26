## ADDED Requirements

### Requirement: 统一分发

系统 SHALL 提供独立安装的 @ruan-cat/docs-enhance 及可选 /vue、/react、/vitepress 入口。

#### Scenario: 独立使用

- **WHEN** 在未安装 Vue 和 React 的 Node 环境导入核心
- **THEN** 不访问浏览器全局且不加载框架或图表引擎

#### Scenario: 保留宿主配置

- **WHEN** VitePress 通过 md.use 和主题钩子接入
- **THEN** 无需包装顶层配置，原有插件和 Mermaid 组件仍可用

### Requirement: VitePress 预设展示与兼容

预设 SHALL 提供 Markdown 表格和 Mermaid 的可交互功能页，保留已有组件和宿主自定义钩子。

#### Scenario: 围栏只渲染一次

- **WHEN** 默认预设遇到受支持的 Mermaid、仅旧版支持的语法和普通代码
- **THEN** 分别使用 docs-enhance、旧 Mermaid 组件和原代码渲染器，同一围栏不重复渲染

#### Scenario: 宿主保留控制权

- **WHEN** 用户设置 Markdown 回调、选择旧版或自行处理围栏，并注册应用回调
- **THEN** 保留用户设置，回调不重复执行，显式 Mermaid 组件仍可使用

#### Scenario: 预设站的表格与图表实测

- **WHEN** 浏览两个功能页，在亮暗及窄屏下打开并退出预览，或切页后返回
- **THEN** 表格复制原文，宽表可滚动，动态内容不提供静态放大，焦点框完整，中文查看器和工具栏不重复

### Requirement: 可读正文和可逆增强

系统 SHALL 在无脚本时保留正文，在挂载后为每个目标提供一组可用操作。

#### Scenario: 静态表格

- **WHEN** GFM 表格含链接、转义竖线与对齐符
- **THEN** 复制结果与源区间一致，全屏预览无重复 ID，缺少原文时隐藏复制

#### Scenario: 有状态表格与路由

- **WHEN** 表格含交互组件或站内往返切页
- **THEN** 不移动或复制有状态节点，旧预览和事件释放，新页点击一次只执行一次

#### Scenario: 图形与回退

- **WHEN** 图表渲染成功或抛错
- **THEN** 成功时可复制源码、查看、缩放、复制图片与导出 PNG/SVG，失败时保留可读源码且无失效控件

#### Scenario: 状态图的默认布局触发已知压缩异常

- **WHEN** remark 或 Markdown-it 编译带有多个起点和转移标签的 `stateDiagram-v2`，默认渲染抛出 `Invalid hitboxes for scanline constraint calculation`
- **THEN** 共享渲染器 SHALL 在不改写输入的前提下最多重试一次。成功时亮暗两图均保留独立起点、节点、转移方向与标签，复制结果与原文一致；失败时保留宿主原有回退链。

#### Scenario: 状态图重试不影响正常图和其他错误

- **WHEN** 默认渲染成功、图种不匹配、发生其他异常或返回无效尺寸
- **THEN** SHALL 不启动间距重试，保留原有成功输出、源码或宿主专用渲染器，不产生重复卡片。

#### Scenario: 图形引擎返回零尺寸

- **WHEN** 生成的任一主题 SVG 画布宽或高为零
- **THEN** 保留原围栏可读，不创建空查看器或无效导出操作

### Requirement: 跟随宿主主题

组件 SHALL 映射背景、前景、主色和边框，接受用户覆盖和缺失回退。

#### Scenario: 动态切换

- **WHEN** 宿主在弹窗打开期间更改暗色和品牌色
- **THEN** 工具栏与弹窗随之更新，图表切换对应明暗图，导出对应当前图，单独记录图内品牌色限制

#### Scenario: 主题覆盖和页面往返

- **WHEN** 使用 Docus 默认亮色、覆盖 VitePress 边框或在 Fumadocs 示例切换暗色后换页
- **THEN** 亮色默认链接与焦点轮廓清晰，单元格响应显式边框色，允许会话存储时整页往返保持所选主题

#### Scenario: 键盘操作与时序图

- **WHEN** 键盘在全屏预览内聚焦链接、触发 Ctrl/Cmd+K 或查看时序图消息
- **THEN** 链接焦点可辨，宿主搜索不叠加，关闭后搜索可用，亮暗时序图消息与画布对比至少 4.5:1

### Requirement: 保留来源站的交互

组件 SHALL 保留两个来源站共同使用的图文操作和完整中文查看器。仅复制成功、下载成功或弹出对话框不能判定等价。

#### Scenario: 表格图文操作

- **WHEN** 阅读普通 Markdown 表格并复制或放大
- **THEN** 复制和放大分别带有 Lucide Copy、Maximize2 图标及中文文本；默认 106×40、间距 8px，成功或失败在按钮内反馈并于 3 秒后恢复，关闭有 X 图标

#### Scenario: Mermaid 卡片与查看器

- **WHEN** 鼠标悬停或键盘聚焦图表并打开全屏
- **THEN** 卡片底部显示复制图片、下载 PNG、全屏三枚图标，保留可展开与复制的 Mermaid 源码。图面能进入中文 DiagView，提供节点搜索、文字选择、缩放、平移、主题、自定义颜色、增强对比、透明导出、PNG、JPEG、SVG、SVG 源码、WebP、PDF、复制图片、分享、旋转、演示模式与快捷键

#### Scenario: 无后缀页面首次关闭查看器

- **WHEN** 首次直接打开 VitePress 的无锚点 `/cases`，在普通流程图或双起点状态图上点击图面、按 Enter 或点击全屏工具栏按钮，再按 Esc 关闭
- **THEN** 历史回退和路由更新完成后，地址保持不变，原始触发节点 SHALL 仍然连接文档并持有焦点。仅弹窗刚关闭时短暂还焦或新节点取代旧节点均不算通过。

#### Scenario: 同一文章的目录锚点

- **WHEN** 在 VitePress 通过目录定位到标题后，使用键盘打开并退出图表查看器
- **THEN** 当前锚点不丢失，原图面仍连接并获得焦点，其他文章和查询参数变化仍交给宿主路由

#### Scenario: 查看器接管与降级

- **WHEN** 首屏无 JS、查看器加载失败、站点切换主题或文章往返
- **THEN** 保留可读 SSR 图片或失败源码，按需加载的交互层严格清洗 SVG 并隔离图中 ID，换页无重复工具栏、无过期弹层

### Requirement: 跨宿主验收

项目 SHALL 在同一视觉工作流中检查 Docus、Fumadocs、VitePress 三个独立 playground 和 VitePress 预设文档站，另外维护两个私有来源站点的回接记录。

#### Scenario: 预设站持续回归

- **WHEN** 增强包、预设包或构建依赖变化触发视觉工作流
- **THEN** 对当前提交的预设站执行亮暗、桌面与窄屏检查，验证无后缀及 .html 页面、锚点与 Esc 后原节点还焦，增强图和旧时间线分别只渲染一次，换页后表格可用，失败保留截图

#### Scenario: 公开样例验证

- **WHEN** 从同一版产物分别构建三站
- **THEN** 多页源码、长宽表、多图、失败围栏可复现，并分别记录 SSR、浏览器与换页结果

#### Scenario: Docus 正文表格链接

- **WHEN** 阅读 Docus 默认亮暗主题的增强静态表格，链接未悬停，包括首次水合前及禁用 JavaScript 时
- **THEN** 链接与背景对比至少 4.5:1，键盘聚焦可辨，显式主色仍优先，表格外链接的颜色不变

#### Scenario: 三站生产部署

- **WHEN** dev 的同一版本通过 Cloudflare Workers 静态资源部署至三个独立自定义域名
- **THEN** 正文、资源和深链接通过 HTTPS 可访问，未知路径返回 404，Dot 在生产 URL 上复验三站交互并留存截图，自动构建与首次部署分别验证

#### Scenario: 私有来源项目验收

- **WHEN** Common 与 QQ Bot Task 试用同一版本
- **THEN** 分别核对原有查看器、Docus 回退和 QQ 静态正文与 timeline，未实测不得宣布完成
