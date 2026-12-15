# 工作区专项处理

## Oxfmt 与 rumdl

- 检查工作区、分语言 formatter 与保存动作。已有根 `.oxfmtrc.json`、`.oxfmtrc.jsonc` 或默认 Oxc 时，脚本推荐 `oxc.oxc-vscode`，不补 Prettier。根 `.rumdl.toml` 或工作区启用 rumdl 时推荐 `rvben.rumdl`，显式关闭优先。已有推荐仅按授权移除。动态配置手工核对。
- 获准切换后按语言合并下方设置。检查用户级 JS、TS、Vue、JSON、JSONC、YAML 等覆盖值，必要时按 Markdown 的方式逐项设置。保留无关动作。仅在要求关闭 ESLint 时将工作区 `eslint.enable` 设为 false，`source.fixAll.eslint` 设为 `never`，避免重新推荐。关闭其他 formatter 前核对未覆盖语言。
- 仅排版时略去 rumdl。需要中文间距时先确认项目只启用 MD089。不要同时启用 fixOnSave 和 source.fixAll.rumdl。用户级禁用、工作区启用需要单独的用户设置授权和备份。推荐不会自动安装或启停扩展。

```jsonc
{
	"editor.defaultFormatter": "oxc.oxc-vscode",
	"editor.formatOnSave": true,
	"editor.formatOnSaveMode": "file",
	"oxc.enable.oxfmt": true,
	"oxc.enable.oxlint": false,
	"[markdown]": { "editor.defaultFormatter": "oxc.oxc-vscode" },
	"[skill]": { "editor.defaultFormatter": "oxc.oxc-vscode" },
	"rumdl.enable": true,
	"rumdl.lint.run": "onSave",
	"rumdl.fixOnSave": false,
	"editor.codeActionsOnSave": { "source.fixAll.rumdl": "explicit" }
}
```

静态验收检查折叠、推荐、有效分语言设置和排除项。重启扩展宿主后记录实际运行的版本与来源，特别是 rumdl 可能使用内置二进制。实际保存普通 Markdown 和 SKILL.md，核对中文英数间距、链接和围栏代码，比较项目命令输出。报告未测项。

若 Ctrl+S 后连续空行仍在，先用同一文件的副本对照项目 Oxfmt 输出。rumdl 的 MD089 只处理间距，`0 issues` 无法证明 Oxfmt 已运行。检查当前窗口的 Oxc 启用状态、分语言默认值和 `Oxc (Fmt)` 启动日志。全局禁用时只按授权在目标工作区启用并复测，不擅自切换其他项目，也不追加 Markdown 规则掩盖扩展未激活的问题。

## JSONC 与格式化

> 注意：模板文件顶部说明使用 `//` 行注释，说明该文件在 monorepo 内为何被工作区关联为 `jsonc`，以及作为 JSONC（`extensions.json` 特例）的编写约束。写入目标项目的 `.vscode/extensions.json` 后，由 VS Code 按 JSONC 正常解析；如果目标项目也维护模板副本，应显式关联为 `jsonc`，不要降级成纯文本。

**JSONC 语法安全要求：**

- `.vscode/extensions.json` 可以保留 `//` 行注释和分组注释，因为 VS Code 会按 JSONC 解析该文件。
- 模板顶部说明必须优先使用 `//` 行注释。
- 不要用外层 `/* ... */` 块注释包裹包含 `/* */`、`*/`、代码片段或注释语法示例的说明文本；这会提前结束块注释并造成语法错误。
- 不要为了消除解析错误而删除说明注释、分组注释或扩展用途注释。正确目标是“保留注释且语法安全”。
- 写入目标项目后，必须用 JSONC parser 验证 `.vscode/extensions.json`，不能只依赖 VS Code 目测。

### Prettier JSONC 兼容规则

本技能落地的 `.vscode/extensions.json` 默认保留注释，因此它是 JSONC 而不是严格 JSON。执行时必须检查目标项目的 Prettier 链路，避免“VS Code 能读，但格式化器报错”。

处理步骤：

1. 检查本次创建或更新的 `.vscode/extensions.json`、`.vscode/settings.json` 是否包含 `//` 行注释、块注释或尾逗号。
2. 读取目标项目的 `package.json`、`prettier.config.*`、`lint-staged.config.*`，判断 `format`、lint-staged 或提交钩子是否会格式化 `*.json` 或所有文件。
3. 如果 JSONC 文件会进入 Prettier 且改动在本次范围内，则在目标项目 `prettier.config.mjs` 中追加精确 override；本模板禁止尾逗号，因此同时收敛 `trailingComma: "none"`：

   ```text
   /** @type {import("prettier").Config} */
   const config = {
     overrides: [
       {
         files: ".vscode/extensions.json",
         parser: "jsonc",
         trailingComma: "none",
       },
     ],
   };

   export default config;
   ```

4. 如果 `.vscode/settings.json` 也保留注释，可以和 `extensions.json` 合并为精确文件数组：

   ```text
   {
     files: [".vscode/extensions.json", ".vscode/settings.json"],
     parser: "jsonc",
     trailingComma: "none",
   }
   ```

5. 如果已有 `overrides`，只追加缺失项或修正同一文件的 parser / `trailingComma`，不要删除现有 parser、plugins、printWidth、tabWidth、endOfLine 等项目配置。
6. 不要把 `**/*.json` 全部设置为 `jsonc`。`package.json`、lockfile、以及第三方严格 JSON parser 读取的配置仍应保持严格 JSON。
7. 如果目标项目没有 Prettier 配置，或格式化命令不会覆盖 `.vscode/extensions.json`，也要在反馈中明确说明判断结果，不要无声跳过。

有项目 Prettier 时在目标根目录做窄范围检查。解析报错与排版差异分开报告，不运行全仓格式化：

```bash
pnpm exec prettier --parser jsonc --trailing-comma none --check .vscode/extensions.json
```

如果目标项目存在 Prettier 配置，或 `format` / lint-staged 会处理 JSON 文件，还要验证项目级 Prettier 配置能正确接管：

```bash
pnpm exec prettier --check .vscode/extensions.json
```

如果 `.vscode/settings.json` 保留注释，同样纳入窄范围检查：

```bash
pnpm exec prettier --parser jsonc --trailing-comma none --check .vscode/settings.json
pnpm exec prettier --check .vscode/settings.json
```

## 大仓库性能

**大型 monorepo 性能策略**：

- `files.exclude`、`files.watcherExclude`、`search.exclude` 必须按同一批目录同步补齐；只改其中一层会留下文件树、监听器或搜索索引的性能缺口。
- 默认排除常见依赖、构建产物、缓存、日志、测试报告和 sourcemap，例如 `node_modules`、`.git`、`dist`、`dist-ssr`、`build`、`.next`、`.nuxt`、`.output`、`.vite`、`.vitepress/dist`、`.vitepress/cache`、`.vuepress/dist`、`.vuepress/cache`、`.turbo`、`.vercel`、`.cache`、`.temp`、`.tmp`、`coverage`、`.nyc_output`、`.vitest-reporter-html`、`.eslintcache`、`.stylelintcache`、`*.tsbuildinfo`、`*.map`、`logs`、`*.log`。
- `search.indexing.maxFileSize` 默认收敛为 `1048576`，避免 500MB 级别设置导致搜索索引吞入大文件。
- TypeScript 默认补齐 `typescript.tsserver.maxTsServerMemory: 4096`、`typescript.disableAutomaticTypeAcquisition: true`、`typescript.tsserver.watchOptions` 和 `typescript.tsdk: "node_modules/typescript/lib"`。

### 高风险项目加固

当项目是大型 pnpm/turbo monorepo、打开 VSCode 明显变慢、`Code.exe`/`rg.exe`/`tsserver.js` 持续占用 CPU，或存在大量生成产物时，按以下策略加固：

- 可把 `typescript.tsserver.maxTsServerMemory` 从 `4096` 提高到 `8192`，但不要用它替代精确 `tsconfig` 与排除规则。
- 禁用或限制会索引全仓的 AI 扩展，例如将 `Codegeex.RepoIndex` 设为 `false`，或在扩展自身配置中限定索引范围。
- `.gitignore` 与 VSCode 三层排除规则需要同步维护；Git 忽略只影响版本控制，不会自动减少 VSCode 文件树、监听器和搜索索引压力。
- Windows Defender 可按需排除项目内的 `node_modules`、`.git`、`.tmp` 等高频 I/O 目录，减少实时扫描对 VSCode 启动和搜索的干扰。
- 根 `tsconfig.json` 的 `include` 应精确到源码目录，不要把 `.md`、`.github`、`.cursor` 等无关目录纳入 TypeScript 范围。
- 对外分发的技能文档只写通用经验与相对路径，不要求用户读取本机诊断报告或开发期绝对路径。

性能诊断只报告证据和建议。另改 tsconfig、Git 忽略、用户配置或系统设置需要对应的任务范围，不能随初始化一起改。

## 文件嵌套迁移

模板已将 `explorer.fileNesting.patterns` 的规范根节点改为：

```json
{
	"AGENTS.md": "CLAUDE.md,GEMINI.md,DESIGN.md",
	"package.json": "lychee.toml,.oxfmtrc.json,.rumdl.toml"
}
```

这是与 `init-ai-md` 的 `AGENTS.md` 唯一事实来源策略配套的破坏性变更。处理已有 `settings.json` 时：

- 如果存在旧模板项 `"CLAUDE.md": "GEMINI.md,AGENTS.md"`，先移除该项，再写入新的 `AGENTS.md` 项；不要把两个根节点并列保留。
- 保留用户其他无关的 `explorer.fileNesting.patterns` 配置；用户已明确自定义的 `AGENTS.md` 值按用户优先原则处理，并在反馈中说明未完全收敛。
- `"package.json": "lychee.toml,.oxfmtrc.json,.rumdl.toml"` 把断链门禁与两个格式化配置折叠在同级 `package.json` 下。已有规则按逗号分隔追加缺项、去重并保留自定义模式。没有对应文件时不创建文件、不切换工具。
