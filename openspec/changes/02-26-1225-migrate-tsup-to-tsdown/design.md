# 第二阶段 · 12 个包的构建

> **当前执行方式（2026-12-26）**　以下 Dot 调度方案是初始设计。现在由本地 Codex 和 Astra X High 执行、复核，在独立 Windows 检出中使用 pnpm 12.31.0 和真实 Chrome，按 PR 现有检查记录 Linux 覆盖。允许逐项核对的间接 peer 变化。只在有实际证据时勾选，不凭上一批结果推定新提交通过。详见 [进度快照](agent-progress.md)。

## Context

前置为 [脚本阶段](../01-26-1225-migrate-tsx-to-vpx/design.md) 通过。保持原有 TS 工具版本做对照。当前 12 份配置均使用 tsup 8.5 系列，实际输出与 package.json 指向未必一致。

## Goals / Non-Goals

逐包保留约定的源码、dist 和类型入口。禁用批量重写 exports，不引入 vp pack。第三方依赖内部仍使用 tsup 不计入自有调用。

## Decisions

- 以 [tsdown 0.23.12](https://registry.npmjs.org/tsdown/0.23.12) 为候选，依 [迁移指南](https://tsdown.dev/guide/migrate-from-tsup) 显式设置格式、target、声明、清理和资源复制。逐包翻译选项，自动迁移难以证明多目录清理顺序。旧 TS 4.9 插件先用隔离的兼容 TS 5.9 工具链验证，记录差异，不能偷偷提前切换公开契约。
- 构建前后各取 pnpm pack 的清单、文件名、许可、导出键、条件映射与类型签名。将本次所有内部依赖也解析到本批压缩包，禁用工作区链接和路径别名，检查实际 resolve 路径。分别用 ESM、CJS、浏览器隔离上下文和 tsc --noEmit --skipLibCheck false 消费各包声明支持的入口。源码导出按原有宿主测试，单独检查实际 dist 声明。
- skill-check 现从 metafile-esm.json 取 cli.js 输入和外部依赖。先验证新构建器可提供的模块清单，再将实际内联模块映射到包版本、LICENSE 和 NOTICE。与旧清单逐项解释增减，保留仅 Node 内置外部依赖、shebang 和确定性排序。缺证据即停，不猜测元数据格式。

## Risks / Trade-offs

默认 clean 可能清掉 utils 的嵌套输出 → 只在整组开始清理一次，连续构建两次。IIFE 后缀变化 → 对照 domains 基线显式设置输出文件名。资源目录变化 → 在安装目录读取通知素材。CJS 互操作变化 → 实测 require 返回形状及 Commitlint 加载。

## Migration Plan

1. 在 Dot 云机逐个试点 taze-config、domains、skill-check，在独立目录运行 pnpm --dir <包目录> run build 和 pnpm --dir <包目录> pack --pack-destination <临时目录>。对照旧产物后再切换正式脚本。监听做一次文件变动并确认退出，无残留进程。
2. 云端冻结安装，逐包构建全部 12 包，运行上述压缩包矩阵和 pnpm --filter @ruan-cat/utils test:entrypoints、pnpm --filter @ruan-cat/skill-check run creator:check。复跑第一阶段。故意缺失许可、静态文件、子路径时，验证检查会失败。
3. 缺少公开入口时回退该包与对应生成物，不用空文件或压低类型检查绕过。全部通过后才交接编译器阶段。

每阶段使用 Node 24.24.0、根指定的 pnpm 12.4.1，记录基线与候选完整 SHA、锁文件摘要、平台、工具实际版本、命令、退出码、耗时、失败样本和产物差异。证据由 Dot 留存，交接快照只列最近三项索引。工作树漂移时重取基线。无证据的检查保持未勾选。

统一遵守 [Dot 调度和提交约定](../01-26-1225-migrate-tsx-to-vpx/design.md)。安装、构建、脚本及浏览器测试均在 Dot 隔离云电脑执行，无发布凭据、无生产写入。禁止用真实发布、清理、通知或部署验证脚本。每阶段通过后记录可回退提交，失败时停止扩展，按阶段恢复相应配置、脚本与锁文件并复跑基线，不改写共享历史。公开入口、peer、最低运行版本或行为如需破坏性变化，先给出最小复现和影响包，等用户决定。

## Dot 三站视觉与交互验收

A05–A09 提交分包证据后，集成者在 Dot 的隔离目录按各站 package.json 串行运行 `pnpm --dir demos/docs-enhance-<站名> run build`，站名为 docus、fumadocs、vitepress。三站都会运行共享 prepare.mjs，禁止并发覆盖语料。按各站真实输出目录在云机环回地址用独立端口提供静态站点。禁止 deploy。核实候选站实际加载本批依赖，避免旧缓存或线上版本混入。

A10–A12 分站执行，A13（Astra，X High）独立复核。参考 [既有浏览器案例](../../../docs/reports/26-1220-docs-enhance-browser.md) 和 [原站对照](../../../docs/reports/26-1220-docs-enhance-parity.md)，用当前基线重新取图。Dot 云机内部使用真实浏览器和独立 profile，记录浏览器版本、字体、缩放、设备像素比、时区与视口；固定内容，等字体、图表和动画稳定。

| 负责人 | 站点      | 基础、压力、换页路径                 |
| ------ | --------- | ------------------------------------ |
| A10    | Docus     | /docs、/docs/cases、/docs/navigation |
| A11    | Fumadocs  | /、/cases、/navigation               |
| A12    | VitePress | /、/cases、/navigation               |

1. 每版本 3 站 × 3 页 × 2 主题 × 2 视口（1440×900、390×844）共 36 个页面组合。基线和候选配对留图，逐项核对响应、正文、样式、横向溢出、控制台和资源失败。404、白屏、脚本异常、主题丢失或新增裁切均退回。无交互控件的路由标明不适用，不能抵扣有控件页面。
2. 每站在有控件的页面补测亮暗主题、桌面与窄屏下的全屏表格和 Mermaid 查看器。检查图标、焦点轮廓与边框，Tab、Esc、Ctrl+K 的焦点恢复和单弹窗，主题跨页保持，图形非零尺寸、缩放、复制、下载 PNG 解码，异常图形和禁用 JS 的可读回退。剪贴板或下载不可用时保留失败步骤，不冒充通过。
3. 证据按 SHA/站点/路由/视口/主题/状态分目录，附截图对、DOM 测量、错误日志、操作步骤和摘要值。A13 检查全部差异并在每站独立重放桌面和窄屏交互。动态区域按稳定状态和测量复核。差异退给 A09 或对应包负责人，复测失败及相邻场景。新 SHA 重建并刷新矩阵。关闭本批浏览器、端口和临时目录，保留授权证据副本。
