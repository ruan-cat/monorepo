## ADDED Requirements

### Requirement: 统一分发

系统 SHALL 提供独立安装的 @ruan-cat/docs-enhance 及可选 /vue、/react、/vitepress 入口。

#### Scenario: 独立使用

- **WHEN** 在未安装 Vue 和 React 的 Node 环境导入核心
- **THEN** 不访问浏览器全局且不加载框架或图表引擎

#### Scenario: 保留宿主配置

- **WHEN** VitePress 通过 md.use 和主题钩子接入
- **THEN** 无需包装顶层配置，原有插件和 Mermaid 组件仍可用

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

### Requirement: 跨宿主验收

项目 SHALL 维护 Docus、Fumadocs、VitePress 三个独立私有 playground 与两个来源站点的回接记录。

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
