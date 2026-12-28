# TypeScript 7.1.2 交接快照

## 集成验收

[86d23fb2](https://github.com/ruan-cat/monorepo/commit/86d23fb2d3c96b7de67f7450536314fd1bb3390e) 是实现候选。仅更新工件后仍需复跑，最终 SHA、三枚附注标签的候选映射和最新检查结果以 [PR #179 进度](https://github.com/ruan-cat/monorepo/pull/179) 为准。未执行打标、合并、部署或发布。

| 范围     | 结果与边界                                                                                                                                                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Windows  | 冻结安装，28 个工作区均为 7.1.2。`pnpm run ci` 构建 23/23、文档 13/13、缓存命中 0。两项 Turbo 输出匹配警告对应的 4 份 HTML 已实查。                                                                                                  |
| 类型     | `pnpm run typecheck` 通过。根引用、练习应用引用和真实叶子合计 33 份，另有 Nuxt 生成配置。对 33 份逐一复跑三项原生命令均返回 0。                                                                                                      |
| 测试     | Vitest 669 通过、4 跳过、0 失败。Git 夹具 9/9，临时资源 10 通过、1 跳过，发布工具 20/20 和 16/16，utils 入口 4/4，路由器 41 个单元、2 个 Worker、4 个集成测试均通过。                                                                |
| 独立装包 | 12 包冷构建与复建一致。运行时矩阵通过，严格类型正例 28/33，错误输入 33/33 命中。新增失败 0，原始退出码保留。[五组延期项和完整包指纹](../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/agent-evidence/26-1227-tar-consumers.md)。 |
| Chrome   | 三站正式矩阵 102/102，独立复放 12/12。186 对截图与旧版对照，180 对字节相同，最大通道差 3/255，DOM 差异 0。仓内三站 13/13，预设站 4/4，预设单测 14/14。另有 4 项非正式路径失焦，两版均可复现。                                        |
| GitHub   | [Chromium](https://github.com/ruan-cat/monorepo/actions/runs/52017903434/job/160835160573)、注册表双平台和其他实际检查合计 10 项通过。`tester` 仅推送 dev 触发，PR 上跳过 1 项，未执行完整 Linux tester。                            |
| 独立复核 | A18 核对脚本、12 份归档、332 张截图摘要、Windows 命令和标签冲突。未新增 Dot 云任务，本机未查到本任务的活动调度。本轮未重新接入旧云机，旧云机的底层回收状态未独立复验。                                                               |

修复了冷启动时其他构建器提前读取 Nuxt 和 Nitro 配置的问题。它们由根类型检查命令在相应依赖就绪后显式传入，保留两个项目的检查。单独构建文档站无需先生成其他站点的配置。

## 根项目复验

在 [d02cbb2f](https://github.com/ruan-cat/monorepo/commit/d02cbb2ff3e2a86efb4dbab907e90a0ffc113828) 按 [开发工具链说明](../../../README.md#500-开发工具链) 先构建，再运行 `pnpm run typecheck`。验收时满足下列条件。

- Vue 编译器先检查组件并产出实际声明。Nuxt 生成服务端配置。`tsc -b --noEmit --force` 返回 0。根配置和练习应用的入口只管理项目引用，两个入口各自的叶子与 Nuxt 生成项目均已检查。
- 逐一运行 `tsc -p <配置> --showConfig`、`--listFilesOnly` 和 `--noEmit`，三项各 33/33 返回 0。根脚本项目覆盖此前漏列的 6 个声明文件。原有 1 份组件生成模板自带的禁检注释未改。给练习输入组件传字符串值和布尔开关时通过，改成两个数字后准确检出两处 TS2322。
- 以 `b74a9df6` 冻结检出的受跟踪文件为准，实际读入 589 项。按宿主拆分后，工作区项目读入 572 项，其中新增 7 项，原有 565 个工作区输入全部保留。其余 24 个是分发的技能模板，按设计采用独立宿主，未改变模板代码或工具版本。
- 独立模板 17 项严格验证通过，6 项验证了加载或运行但仍有类型诊断，1 项依赖使用方提供的 UI 包。未把占位符、`noCheck` 或只转译当作语义检查。Node 脚本另有 7 份 TS 严格验证通过，Nitro 验证器的 6 个 HTTP 场景通过，附加的 JS 语义检查有 2 条诊断。

## 12 月 27 日的类型修复

从 `b74a9df6` 重新冻结安装后，对每个项目核对 `--showConfig`、`--listFilesOnly` 和实际宿主。以下为增量复验，旧表保留以便对照。

| 项目           | 对应提交和验证                                                                                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| utils 构建     | `12c4734f`、`0b237fc2`、`7e97eefa`。原 77 项显式输入和 80 个项目文件逐项相同。TS 7.1.2、vue-tsc、Axios 正负约束通过。19 个用例通过，2 个旧跳过。                             |
| 根路径项目     | `8ff7bfb1`、`2939a246`。补入实际读取的清单，TS 7.1.2 的 noEmit 和声明生成均通过。通知服务 33 项和 MCP 41 项通过。                                                            |
| 根测试项目     | `2ac63eaf`、`5c2e02f5`。92 条漏列输入修复。vue-tsc 对真实 SFC 执行 noEmit 和声明生成均通过。随后在 `991f4bcd` 接入生成声明，原生编译器也可解析域名页。                       |
| Markdown       | `eabdf7d5`。按模板单测注入 11 个字段后，保持 944 份 Markdown、1 份 Vue 和 2 份源码逐项一致，vue-tsc 通过。未渲染的两份事故模板有 12 条占位符诊断。域名及模板 24 项测试通过。 |
| VitePress 构建 | `03be38f0`。Bundler 严格检查包含第三方声明，原 14 项显式输入和 21 个项目文件齐全。保持 1.6.x，补正四个依赖的声明。无补丁外部消费另列。                                       |

## 运行环境与提交

- 实施分支 `upgrade/ts71-tsdown-vpx` → `dev`，[PR #179](https://github.com/ruan-cat/monorepo/pull/179)。Windows x64，Node 24.24.0、pnpm 12.31.0，锁文件 SHA-256 `cd4b3392896b5496e4c3db141f903748fb37f4e26dedde344a591b9baaf47eda`。
- `e662d049` 统一编译器，`a64f873b` 复核测试夹具，`cfb11c2f` 修正文档站与外部依赖，`84de120c` 修正异步测试，`4e616cf5` 限定 Volar 使用的内部编译器，`bf44a43c` 修复 TS 5.0 的 CJS 声明。私有根包在 [94fdd77e](https://github.com/ruan-cat/monorepo/commit/94fdd77e96a174377f9a8ff91dc726636e1d2fba) 升到 5.0.0。未改变公开包的版本和 peer 承诺。
- 验收索引：[脚本](../archive/26-1228-01-26-1225-migrate-tsx-to-vpx/agent-progress.md)、[12 包独立消费](../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/agent-evidence/26-1227-tar-consumers.md)、[当前风险与未通过项](agent-findings.md)。任务状态以 [tasks.md](tasks.md) 为准。

## 版本与生成物

`pnpm -r list typescript --depth 0` 及各包 `pnpm exec tsc -v` 确认 16 份直接开发依赖均精确锁定为 7.1.2。含根的 28 个工作区实际运行均返回 7.1.2，Windows 原生编译器为 @typescript/typescript-win32-x64。4 个需要显式补齐编译器的包为 Commitlint、Taze、Domains、VitePress preset。12 包清空产物后重新打包，再次构建输出一致；11 包实际记录到 25 次 TS 7.1.2 声明生成，VuePress 保留公开源码类型。

旧版 JS API 仅限单独验证过的工具。Vue 语言服务、vue-tsc 2.2.12、TypeDoc 0.28.20、unplugin-dts 1.1.2 和 Twoslash 的内部兼容版本为 5.9.3。预设站单独给 compiler-sfc 注册对应 JS API，未全局替换 tsc。Utils 用 7.1.2 与独立 vue-tsc 各生成同名 56 份声明，TypeDoc 返回 0，保留 20 条文档警告。两份练习项目真实 Vite 构建通过，组件生成类型和样式。旧版支持范围内的 Utils 和 Release Toolkit CJS 声明分别用 TS 5.0.4、5.9.3、7.1.2 复测，正例通过，错误入参仍被拒绝。

## 前次候选回放

独立 Windows 检出 `94fdd77e` 按 README 顺序复核，锁文件与 Git 状态保持不变。冻结安装、根与子包版本检查正常。Turbo 构建 23/23、文档任务 13/13，均无缓存命中。Vitest 单 worker 通过 668 项、跳过 4 项。首次并发测试的 4 处超时和文档插件的 Git 配置锁竞争在原超时、串行重跑下均未再出现。三站 102 项、附加复放 12 项、预设站 Chrome 4 项通过，另见 [GitHub 浏览器检查](https://github.com/ruan-cat/monorepo/actions/runs/51965199838/job/160667330623)。

用 `commitlint --from a23ff0d4 --to 4f303fe8 --strict` 回验 83 个实施提交，退出码 0。根变更含破坏性说明；阶段 01 的脚本提交、阶段 02 的压缩包和阶段 03 的编译器对应关系见本页及前两阶段快照。候选后续提交由 PR 记录最新 SHA、检查结论及未验证范围，避免记录本身反复更改验收输入。

| 附注标签候选                    | 核对结果                                                 |
| ------------------------------- | -------------------------------------------------------- |
| `toolchain/v4.1.1-before`       | `a23ff0d442bdd272647049509bc75331b5a9427c`，私有根 4.1.1 |
| `toolchain/v5.0.0-after`        | 实现候选 `86d23fb2`，工件复验后按 PR 记录定位            |
| `@ruan-cat-monorepo/root@5.0.0` | 与 after 同一提交，私有根版本为 5.0.0                    |

本地及远端均未发现同名标签。未执行打标、合并或发布。

## 历史对照（本轮修复前的 33 份配置）

下表记录 `4e616cf5` 对应工作区的实际检查。每行分别运行 `tsc -p <文件> --pretty false`，附加 `--showConfig`、`--listFilesOnly` 或 `--noEmit`，增量输出隔离。退出码 0 表示命令完成。引用项目要检查叶子，不能把空输入算作类型通过。后续根版本和声明内联调整在 PR 中单列候选复验。

| 配置                                                       | 展开 | 列出文件 | 不输出 | 说明                           |
| ---------------------------------------------------------- | ---: | -------: | -----: | ------------------------------ |
| `packages/skill-router-mcp/tsconfig.json`                  |    0 |        0 |      0 | 通过                           |
| `learn-create-compoents-lib/components/tsconfig.json`      |    0 |        0 |      2 | Vue 宿主通过，原生检查 TS2307  |
| `packages/utils/tsconfig.build.json`                       |    0 |        0 |      2 | TS2694、TS2307、TS1343、TS2616 |
| `tsconfig.base.json`                                       |    0 |        1 |      2 | TS2540、TS2322、TS2307、TS7006 |
| `tsconfig.json`                                            |    0 |        0 |      2 | TS2304、TS2307、TS7006、TS2353 |
| `tsconfig.path.json`                                       |    0 |        0 |      2 | TS2769、TS2339、TS2740、TS2531 |
| `tsconfig.test.json`                                       |    0 |        0 |      2 | TS6307、TS2769、TS2307、TS2339 |
| `tsconfig.md.json`                                         |    1 |        1 |      2 | TS18003                        |
| `tsconfig.vite-node.json`                                  |    0 |        1 |      2 | TS6059                         |
| `demos/gh.zou-hong-run.dobang/tsconfig.json`               |    0 |        0 |      0 | 通过                           |
| `learn-create-compoents-lib/test-app/tsconfig.json`        |    0 |        0 |      0 | 仅引用，另验两个叶子           |
| `vite-plugins/vite-plugin-ts-alias/tsconfig.json`          |    0 |        0 |      0 | 通过                           |
| `packages/cf-build-notifier/tsconfig.json`                 |    0 |        0 |      0 | 通过                           |
| `packages/claude-notifier/tsconfig.json`                   |    0 |        0 |      0 | 通过                           |
| `packages/docs-enhance/tsconfig.json`                      |    0 |        0 |      0 | 通过                           |
| `packages/release-toolkit/tsconfig.json`                   |    0 |        0 |      0 | 通过                           |
| `packages/skill-check/tsconfig.json`                       |    0 |        0 |      0 | 通过                           |
| `packages/utils/tsconfig.json`                             |    0 |        0 |      0 | 通过                           |
| `packages/vercel-deploy-tool/tsconfig.json`                |    0 |        0 |      0 | 通过                           |
| `configs-package/commitlint-config/tsconfig.json`          |    0 |        0 |      0 | 通过                           |
| `configs-package/taze-config/tsconfig.json`                |    0 |        0 |      0 | 通过                           |
| `fork/vitepress-demo-plugin/tsconfig.json`                 |    0 |        0 |      2 | Vue 宿主通过，原生检查 TS2307  |
| `packages/domains/tsconfig.json`                           |    0 |        0 |      0 | 通过                           |
| `packages/vuepress-preset-config/tsconfig.json`            |    0 |        0 |      0 | 通过                           |
| `tests/tsconfig.json`                                      |    0 |        0 |      0 | 通过                           |
| `tests/monorepo-1/tsconfig.json`                           |    0 |        0 |      0 | 通过                           |
| `tests/useIconEffect/tsconfig.json`                        |    0 |        0 |      0 | 通过                           |
| `learn-create-compoents-lib/components/tsconfig.node.json` |    0 |        0 |      0 | 通过                           |
| `learn-create-compoents-lib/test-app/tsconfig.app.json`    |    0 |        0 |      2 | Vue 宿主通过，原生检查 TS2307  |
| `learn-create-compoents-lib/test-app/tsconfig.node.json`   |    0 |        0 |      0 | 通过                           |
| `packages/generate-code-workspace/tsconfig.node.json`      |    0 |        0 |      0 | 通过                           |
| `packages/utils/tsconfig.types.json`                       |    0 |        0 |      0 | 通过                           |
| `packages/vitepress-preset-config/tsconfig.build.json`     |    0 |        0 |      2 | TS2307、TS2834、TS2835、TS2694 |
