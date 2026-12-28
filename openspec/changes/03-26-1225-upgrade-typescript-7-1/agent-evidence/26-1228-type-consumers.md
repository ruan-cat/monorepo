# 2026-12-28 装包消费与安装布局复验

对应 [任务 12、13 的处置与重启条件](../tasks.md#12-独立装包的五组已知失败)。Windows x64，Node.js 24.24.0，pnpm 12.31.0。检出 `90d5a017` 的包源码、根类型配置和锁文件与 `30a838b3` 一致。

## 结果

先按 [历史清单](../../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/agent-evidence/26-1227-tar-consumers.md) 核验 12 份 tar 的 SHA-256，再用本次构建重新打包。两批均在仓库外安装，内部包固定到同批 tar，关闭安装脚本和工作区链接。逐成员比对安装内容，旧包 353 个文件、新包 348 个文件均一致。沿用原宿主依赖及其覆盖规则，更新本地 tar 引用并冻结安装。新锁额外出现 jsonc-parser 3.3.1。没有修改第三方声明。

| 编译器 | 两轮各自的正例 | 两轮各自的负例 | 尚未通过                                  |
| ------ | -------------- | -------------- | ----------------------------------------- |
| 5.0.4  | 5/7            | 7/7            | Utils 路由与自动导入、VueUse              |
| 5.9.3  | 7/7            | 7/7            | 无                                        |
| 7.1.2  | 16/19          | 19/19          | VitePress 公开入口、非公开 dist、VuePress |

原始矩阵两轮均退出 1。33 组逐项比较，诊断位置、错误码和负例结果都未变化。失败组仅在原宿主正例退出 0 且负例仍在错误调用处命中时才能记为已修复。接受现状、延期和退役验收均不改变本表。

| 本次涉及失败的包                  | 版本   | tar SHA-256                                                        |
| --------------------------------- | ------ | ------------------------------------------------------------------ |
| @ruan-cat/utils                   | 4.26.0 | `6fb95ce03f1dc69197738703d83f9116446af070e4aa9c5cc0ed14c266222b6f` |
| @ruan-cat/vitepress-preset-config | 3.3.1  | `2cd70bc651bdc3a77fce49a61152ed542863f506396a042c15be15eff04e5c4b` |
| @ruan-cat/vuepress-preset-config  | 0.4.4  | `f9fd5fe9ac3bb971ef2c759f9d98bb7b11592306f6307e8b86a892f27c2c80eb` |

## 五组最小输入

在普通布局构建后，从各包目录运行 `pnpm pack --pack-destination <独立归档目录>`。在工作区外用 `file:` 安装这些 tar，内部依赖也指向同批 tar，关闭工作区链接和安装脚本。主宿主使用 `@types/node` 22.19.15、Vue 3.5.47、Vite 8.4.2、VitePress 1.6.4、VuePress 2.0.0-rc.20，沿用历史宿主的 `publicHoistPattern: ["*vue*"]`。旧版 tsc 从独立工具目录调用，宿主安装的 TypeScript 仍为 7.1.2。

把下列 JSON 保存为 `tsconfig.probe.json`，每次将一段 TypeScript 写入 `consumer.ts`。先不带末行负例运行，再取消末行注释重跑。使用指定版本的 `tsc -p tsconfig.probe.json --pretty false`。已有第三方报错时，单凭退出码不能判定负例有效。下列样本用于定位五组失败，不替代完整矩阵。

```json
{
	"compilerOptions": {
		"target": "ES2022",
		"module": "ESNext",
		"moduleResolution": "Bundler",
		"strict": true,
		"noEmit": true,
		"skipLibCheck": false,
		"allowImportingTsExtensions": true,
		"types": ["node"],
		"esModuleInterop": true
	},
	"files": ["consumer.ts"]
}
```

### 12.1 路由与自动导入

```ts
import { getRouteName } from "@ruan-cat/utils/unplugin-vue-router";
import { pathResolve } from "@ruan-cat/utils/vite-plugin-autogeneration-import-file";
pathResolve(".");
// pathResolve(false);
```

TS 5.0.4、Vue 3.5.47、Vue Router 4.6.5、unplugin-vue-router 0.12.0。自动导入单独通过，路由单独报 9 条。只导入 `vue-router` 的 `RouteRecordRaw` 也有相同 9 条，Vue 贡献 6 条，路由声明贡献 3 条。负例命中 TS2345。对照宿主 Vue 3.3.13 与 Vue Router 4.4.5 下，组合正例及插件选项的函数赋值通过，两个错误参数均报 TS2345。

旧 Vue 组合仅用于分离路由诊断。`@vueuse/integrations@13.9.0` 声明的 Vue peer 范围是 `^3.5.0`，不能把 Vue 3.3.13 当成同时使用两个入口的推荐方案。

### 12.2 VueUse

```ts
import { useAxiosWrapper } from "@ruan-cat/utils/vueuse";
const f = useAxiosWrapper;
// const bad: number = useAxiosWrapper;
```

TS 5.0.4 单独导入 Vue 或 VueUse 13.9.0 的 `useAxios` 均报同样的 6 条 Vue 声明错误。导入包装器再增加 1 条 TS2383，旧 Vue 对照宿主仅余这一条。对应 [TypeScript #58756](https://github.com/microsoft/TypeScript/issues/58756) 和 [修复 #59416](https://github.com/microsoft/TypeScript/pull/59416)。五泛型调用在 TS 5.9.3 和 7.1.2 下通过，将请求数据的字符串字段改成数字都报 TS2322。保留现有重载和支持范围。

固定本次 Utils tar 和主宿主，只换执行检查的编译器。TS 5.5.4 的组合路由通过，包装器与五泛型调用各剩 TS2383。TS 5.6.2 三项均通过，两种错误路由参数仍各报 TS2345，错误包装器赋值及错误请求字段各报 TS2322。这是已测的可用组合，不能代替 TS 5.0.4 验收，也不要求提高公共包的最低版本。

### 12.3 VitePress 公开入口

本节和 12.4 将 `types` 改为 `["node", "vite/client", "web-bluetooth"]`。宿主使用 VitePress 1.6.4、Vite 8.4.2、@types/web-bluetooth 0.0.21。

```ts
import { setUserConfig } from "@ruan-cat/vitepress-preset-config/config";
import { defineRuancatPresetTheme } from "@ruan-cat/vitepress-preset-config/theme";
defineRuancatPresetTheme();
// defineRuancatPresetTheme(1);
```

TS 7.1.2 只导入上游 `UserConfig` 就有 4 条诊断，包括 Token 自引用、Bluetooth 类型重名及 Vite 类型冲突。单查 config 有 6 条，单查 theme 有 21 条，合查仍为 21 条。负例新增 TS2559。

### 12.4 VitePress 非公开声明对照

```ts
import { setUserConfig } from "./node_modules/@ruan-cat/vitepress-preset-config/dist/config.mjs";
import { defineRuancatPresetTheme } from "./node_modules/@ruan-cat/vitepress-preset-config/dist/theme.mjs";
defineRuancatPresetTheme();
// defineRuancatPresetTheme(1);
```

相对路径下 config 有 9 条，theme 有 6 条，合计去重后 11 条。除上述 4 条外，7 条 TS2307 来自直接读取 dist 时的模块查找。负例新增 TS2559。该路径只作对照，不加入公开导出。

### 12.5 VuePress

```ts
import { defineRuanCatVuepressConfig } from "@ruan-cat/vuepress-preset-config";
defineRuanCatVuepressConfig({ title: "验证" });
// defineRuanCatVuepressConfig({ title: 42 });
```

TS 7.1.2 与 VuePress 2.0.0-rc.20 下，22 条包括 15 条缺模块、4 条 MathJax 泛型约束、2 条 upath 命名空间语法和 1 条旧版 TypeScript API 引用。负例新增 TS2322。另建对照宿主，只在原清单中补上 15 条缺模块涉及的 14 个包，原有缺失项消失，后 7 条仍在。新解析链还引入其他声明冲突，共 82 条，含 4 条新的缺模块错误。该数字不计入原矩阵，不能据此要求用户批量安装可选包。

## 安装布局

同一检出、同一 `pnpm-lock.yaml`（SHA-256 `032f44ae06a10f01903fac22f84f7da20629fadfadaae52e1dd25bd593fbb48c`），两次离线冻结安装之间移除本次生成的依赖目录、类型缓存和 Nuxt 生成配置。以 `node_modules/.modules.yaml` 的 `virtualStoreDir` 确认实际布局。以下仅为本次 Windows 项目目录和全局存储位于不同盘符的结果。

| 检查                            | 普通布局 | 全局虚拟存储                                               |
| ------------------------------- | -------- | ---------------------------------------------------------- |
| `pnpm run build`                | 23/23    | 22/23，Docus 生成时 Nuxt 组件扫描将跨盘绝对路径传入 ignore |
| `vue-tsc -p tsconfig.docs.json` | 退出 0   | 退出 1，包含 Vue 全局类型跨盘路径错误                      |
| VitePress 预设按原配置检查      | 退出 0   | 退出 0                                                     |
| 额外开启预设完整声明检查        | 17 条    | 147 条，含 Vue 编译器缺少 Babel 类型                       |

复核 13.1 时，在根执行 `pnpm exec tsc -p packages/vitepress-preset-config/tsconfig.build.json --noEmit --skipLibCheck false`。普通布局仍有 17 条。2026-12-28 对照 [包清单](../../../../packages/vitepress-preset-config/package.json)、锁文件和 npm 注册表，在各自允许范围内未发现更高稳定版。

| 包                                                                                                                | 允许范围  | 锁定版与范围内最新稳定版 | 诊断                         |
| ----------------------------------------------------------------------------------------------------------------- | --------- | ------------------------ | ---------------------------- |
| [@leelaa/vitepress-plugin-extended](https://registry.npmjs.org/@leelaa%2Fvitepress-plugin-extended)               | `^1.0.7`  | 1.0.7                    | 6 条组件声明缺失             |
| [@nolebase/vitepress-plugin-git-changelog](https://registry.npmjs.org/@nolebase%2Fvitepress-plugin-git-changelog) | `^2.18.2` | 2.21.1                   | 2 条组件声明缺失             |
| [vitepress-theme-teek](https://registry.npmjs.org/vitepress-theme-teek)                                           | `^1.5.5`  | 1.6.3                    | 8 条组件和 Markdown 类型诊断 |
| [vitepress](https://registry.npmjs.org/vitepress)                                                                 | `^1.6.x`  | 1.6.4                    | 1 条 Token 自引用            |

当日 VitePress 的 `next` 为 2.0.0-alpha.21，在现有 peer 范围外。相关稳定依赖升级或出现新诊断时，先对照这四组原始诊断，再复验 12.3 受影响的公开入口。12.4 仅用于定位声明生成问题。包内构建通过不能证明完整声明检查通过。

复核 13.2 时，在上条命令后加 `--traceResolution`，核对从 `@vue/compiler-core/dist/compiler-core.d.ts` 发起的 `@babel/types` 查找。Vue 编译器 3.5.47 的声明导入该模块，清单直接声明了 `@babel/parser`。从 parser 位置在两种布局中都能解析到 Babel types 7.29.17。从 compiler-core 位置只有普通布局能解析到 `@babel/types/lib/index.d.ts`。全局虚拟存储下在完整声明检查中报 TS2307，另用 `vue-tsc -p tsconfig.docs.json --skipLibCheck false --noEmit --emitDeclarationOnly false --incremental false` 复现同一位置。参见 [Vue #6891](https://github.com/vuejs/core/issues/6891) 的同类历史现象。

普通布局 `pnpm run typecheck` 与 `pnpm exec tsc -b tsconfig.check.json --noEmit --force` 均通过。不要把跨盘组件路径错误与 Babel 类型解析错误合并归因，也不要将布局对照算入上面的装包结果。
