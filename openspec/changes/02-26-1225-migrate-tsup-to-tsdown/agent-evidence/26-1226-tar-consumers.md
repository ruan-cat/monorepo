# 12 包独立消费与 TypeScript 正负例

Windows，Node.js 24.24.0，pnpm 12.31.0。将 [94fdd77e](https://github.com/ruan-cat/monorepo/commit/94fdd77e96a174377f9a8ff91dc726636e1d2fba) 从空产物目录连续构建两次，12 个包重建内容一致。用 pnpm pack 重打的 12 份压缩包与下表已验样本的 SHA-256 全部相同。

**类型正例 26/33，负例 33/33 均检出。** 正例单独编译，负例只在同一输入上追加故意错误。各次编译均使用 strict、noEmit、skipLibCheck=false 和真实类型解析。声明采用 NodeNext，源码及 VitePress 的非公开 dist 采用 Bundler。未用路径别名或本仓链接。

## 33 组明细

“前批”是 consumer-fix 后、CJS 声明修复前的同模式诊断条数。“本批”是 cjs5 后的正例诊断条数。另列的“旧源”以 ee543e56 的入口源码及旧 tsup 产物为对照，未独立重建的组记为 —。负例栏为本批预期并实得的新增错误。正例诊断在坏参测试中未被扣作新错误。

| TypeScript | 包                      | 入口                               | 前批 | 本批 | 旧源 | 归属 | 故意错误                      | 新增诊断        |
| ---------- | ----------------------- | ---------------------------------- | ---: | ---: | ---: | ---- | ----------------------------- | --------------- |
| 7.1.2      | claude-notifier         | 根 require                         |    0 |    0 |    — | 通过 | formatTime(false)             | TS2345          |
| 7.1.2      | commitlint-config       | 根 require                         |    0 |    0 |    — | 通过 | getUserConfig(false)          | TS2559          |
| 7.1.2      | docs-enhance            | 根及 7 个 JS 子路径                |    0 |    0 |    — | 通过 | enhanceDocs(1)                | TS2345          |
| 7.1.2      | domains                 | 根源码                             |    0 |    0 |    — | 通过 | getDomains(false)             | TS2769          |
| 7.1.2      | domains                 | dist/index.js                      |    0 |    0 |    — | 通过 | getDomains(false)             | TS2769          |
| 7.1.2      | release-toolkit         | 公开根及 changelog 插件            |    0 |    0 |    — | 通过 | runSync(1)                    | TS2554          |
| 7.1.2      | release-toolkit         | ESM 根及插件 dist                  |    0 |    0 |    — | 通过 | runSync(1)                    | TS2554          |
| 7.1.2      | release-toolkit         | CJS 根及插件 dist                  |    0 |    0 |    — | 通过 | runSync(1) 和格式化函数传数字 | TS2554 + TS2345 |
| 7.1.2      | skill-check             | 根 ESM                             |    0 |    0 |    — | 通过 | root 传数字                   | TS2322          |
| 7.1.2      | taze-config             | 根配置源码                         |    0 |    0 |    — | 通过 | 默认配置赋给 number           | TS2322          |
| 7.1.2      | utils                   | 根、conditions、monorepo、node-esm |    0 |    0 |    — | 通过 | isConditionsEvery(false)      | TS2345          |
| 7.1.2      | utils                   | node-cjs                           |    0 |    0 |    — | 通过 | isMonorepoProject(1)          | TS2554          |
| 7.1.2      | utils                   | 两个路由及自动导入插件源码         |    5 |    5 |    5 | A    | pathResolve(false)            | TS2345          |
| 7.1.2      | utils                   | vueuse 源码                        |    0 |    0 |    0 | 通过 | useAxiosWrapper 赋给 number   | TS2322          |
| 7.1.2      | vercel-deploy-tool      | 根 ESM                             |    0 |    0 |    — | 通过 | defineConfig(false)           | TS2345          |
| 7.1.2      | vite-plugin-ts-alias    | 根 ESM                             |    0 |    0 |    — | 通过 | tsAlias(false)                | TS2559          |
| 7.1.2      | vitepress-preset-config | 公开 config 和 theme               |   21 |   21 |   82 | C    | 主题工厂传数字                | TS2559          |
| 7.1.2      | vitepress-preset-config | 未导出 dist 的相对路径             |   11 |   11 |   10 | D    | 主题工厂传数字                | TS2559          |
| 7.1.2      | vuepress-preset-config  | 根配置源码                         |   22 |   22 |   22 | E    | title 传数字                  | TS2322          |
| 5.9.3      | release-toolkit         | 公开根及 changelog 插件            |    0 |    0 |    — | 通过 | runSync(1)                    | TS2554          |
| 5.9.3      | release-toolkit         | ESM 根及插件 dist                  |    0 |    0 |    — | 通过 | runSync(1)                    | TS2554          |
| 5.9.3      | release-toolkit         | CJS 根及插件 dist                  |    0 |    0 |    — | 通过 | runSync(1) 和格式化函数传数字 | TS2554 + TS2345 |
| 5.9.3      | utils                   | 根、conditions、monorepo、node-esm |    0 |    0 |    — | 通过 | isConditionsEvery(false)      | TS2345          |
| 5.9.3      | utils                   | node-cjs                           |    0 |    0 |    — | 通过 | isMonorepoProject(1)          | TS2554          |
| 5.9.3      | utils                   | 两个路由及自动导入插件源码         |    5 |    5 |    5 | A    | pathResolve(false)            | TS2345          |
| 5.9.3      | utils                   | vueuse 源码                        |    0 |    0 |    0 | 通过 | useAxiosWrapper 赋给 number   | TS2322          |
| 5.0.4      | release-toolkit         | 公开根及 changelog 插件            |    0 |    0 |    — | 通过 | runSync(1)                    | TS2554          |
| 5.0.4      | release-toolkit         | ESM 根及插件 dist                  |    0 |    0 |    — | 通过 | runSync(1)                    | TS2554          |
| 5.0.4      | release-toolkit         | CJS 根及插件 dist                  |    2 |    0 |    2 | 通过 | runSync(1) 和格式化函数传数字 | TS2554 + TS2345 |
| 5.0.4      | utils                   | 根、conditions、monorepo、node-esm |    0 |    0 |    — | 通过 | isConditionsEvery(false)      | TS2345          |
| 5.0.4      | utils                   | node-cjs                           |    1 |    0 |    1 | 通过 | isMonorepoProject(1)          | TS2554          |
| 5.0.4      | utils                   | 两个路由及自动导入插件源码         |   14 |   14 |   14 | A    | pathResolve(false)            | TS2345          |
| 5.0.4      | utils                   | vueuse 源码                        |    7 |    7 |    7 | B    | useAxiosWrapper 赋给 number   | TS2322          |

## 诊断归属和基线

- **A**　utils 的路由与自动导入子路径。unplugin 及 webpack-virtual-modules 缺少 Farm、Rspack、unloader 与 webpack 声明，TS 5.9 和 7 各 5 条。TS 5.0 另有 Vue、Vue Router 对较新类型定义的依赖，共 14 条。同编译器旧新条数相同。
- **B**　仅 TS 5.0 的 vueuse 有 7 条。6 条来自 Vue 的访问器、NoInfer、ToggleEvent，另 1 条来自本包 src/vueuse/useAxios/index.ts 第 63 行 useAxios 模块扩充的 TS2383。旧源相同。补齐 qs、类型包和 type-plus 后，运行时与 TS 5.9 和 7 的这个子路径均通过。
- **C**　VitePress 公开 config、theme 旧源 82 条，本批 21 条。涉及 Vue 组件声明、Teek、Vite 类型冲突、Web Bluetooth 全局重名、Markdown 类型等。相同外部依赖和入口解析模式下，没有发现新增诊断类别。此对照使用当批外部依赖，不推断旧发布环境的实际条数。
- **D**　非公开 dist 以相对路径直读时，旧 10 条，本批 11 条。新增 1 次相同的 vitepress-theme-teek 解析失败。新声明中两次直接引用了该类型。跨过 pnpm 的包名解析会影响依赖查找，改用实际物理文件为根时两版均 13 条。未按公开入口通过处理。
- **E**　VuePress 两版均 22 条。15 条为可选依赖缺声明，4 条为 mathjax-full 约束，2 条为 upath 内外部命名空间语法，1 条为 vuepress-plugin-md-enhance 对旧 TypeScript API 的引用。
- **CJS**　TS 5.0.4 下，旧 tsup 的 utils 声明报 pnpm-workspace-yaml 相关 TS1479 一次，release-toolkit 根和插件共两次。只将冲突类型内联到 CJS 声明后，上述三处在所有版本都通过。JS、映射及 ESM 类型文件对照未变，新增相应许可。

## 装包、运行与回归

- 12/12 份压缩包以本地 file 依赖和内部 overrides 安装。禁用工作区链接和安装脚本，离线冻结安装完成。锁中各包的 SHA-512、压缩包原始内容和安装后的文件逐一核对，7 条内部依赖均指向本批对应包的物理目录。测试共用一个空白消费项目，外部同级依赖可能由宿主提供。
- Node ESM、CJS、CSS 文件及隔离 VM 里的匿名 IIFE 共 31/31，vpx 执行 6/6 个源码入口，11 个 bin 名称对应的帮助命令均成功。IIFE 未在本轮另开浏览器。Vercel 不安装可选 CLI，不运行部署，通知器仅运行帮助。
- 验证许可及素材存在，模拟删除 CSS、子路径、图标、声音和两类许可共 6/6 被拦截。额外 8 项通过，包括临时目录中 Taze 和 Commitlint 初始化模板、Release Toolkit 的 ESM/CJS 两个 16 项测试运行器、两条错误参数和两条子命令帮助。
- VuePress 和 VitePress 的独立消费站均生成中文页面及 CSS。VitePress 用 setUserConfig、主题工厂、测试专用 Git 记录，以及 Vue compiler-sfc 注册 TS 5.9.3，关闭 llmstxt 和压缩。仍有字体路径警告及部分插件要求 VitePress 2.x 的 peer 提示，当前宿主为 1.6.4。站点测试基于 consumer-fix 批次，随后 cjs5 仅改 CJS 类型和随附许可。
- Release Toolkit 的 watch 在独立副本中按正常改动、语法错误和恢复顺序通过，产生 25 个文件。恢复后压缩包收录的 19 个 dist 文件逐字节一致。源码测试入口从相同构建源补齐，不从发布包假定存在。

## 本批压缩包

| 包                                | 版本   | 成员数 | SHA-256                                                            |
| --------------------------------- | ------ | -----: | ------------------------------------------------------------------ |
| @ruan-cat/claude-notifier         | 0.11.0 |     39 | `aa2783acd2a56b6e4580840883c8d2925d6034092553a5ac1cdc564a42f14a73` |
| @ruan-cat/commitlint-config       | 5.2.1  |     21 | `6d1c38a6e218e21d1b87fbbf79e0f62e4095a2324a151ff640c0e7a5d254cf95` |
| @ruan-cat/docs-enhance            | 0.2.0  |     56 | `a955aac3e29f45aa55ddfd32ed71ef7d5699ef4cc5e2c100e8c692c1b0ce92bc` |
| @ruan-cat/domains                 | 3.0.0  |     17 | `3bb18d48bbad748708ba3714439f48acfcfc49eb4a73d95c70b7120a2c96512f` |
| @ruan-cat/release-toolkit         | 0.3.9  |     27 | `d8173dafda94e13507ef413b6979f8f16b82dc0890b9a86ea696e7584f257ff9` |
| @ruan-cat/skill-check             | 0.2.0  |     27 | `87a903d0d4f985257be108600fe1801219dfea3f2cd942cdf1e8b5d3f1ba6a97` |
| @ruan-cat/taze-config             | 1.1.4  |      9 | `990c06f63b9337ff1bf31df49a22deb89c30bc94056a5a5bf6adf788c7eb2160` |
| @ruan-cat/utils                   | 4.26.0 |     74 | `fa0e85f06be713827d3a9e46f17760d362862d31f4aa1d92f7ff678793fa5ecb` |
| @ruan-cat/vercel-deploy-tool      | 2.2.0  |     33 | `274022875b211c8c9e1c8f9d0f367d4661394f8e2354e71f39679f83b2a02f16` |
| @ruan-cat/vite-plugin-ts-alias    | 0.3.0  |      6 | `a041fc5e587cb87091f8ea38c6364e90a2618dee5f5cc17ffd931367b36c190b` |
| @ruan-cat/vitepress-preset-config | 3.3.0  |     25 | `b1286e3ac30e7896fc41999c4a67690f54a6ddbbcdd0de6c1a80d81c568cf353` |
| @ruan-cat/vuepress-preset-config  | 0.4.4  |     19 | `87cbf49ad4023c3b2b9939d41e3b6c9afb4402843c2e4b378a7d1902d0252148` |

## 复验

从干净检出逐包构建，使用 pnpm pack 生成 tar。用独立项目的 file 依赖及 overrides 把内部包全部指向对应 tar，确认解析路径后在三种编译器版本下按表格逐组检查。混合宿主提供的可选依赖与单包最小安装应分别记录。
