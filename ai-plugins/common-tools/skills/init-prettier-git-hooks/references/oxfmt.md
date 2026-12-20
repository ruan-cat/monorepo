# Oxfmt 与 Markdown 中文间距

## 确认范围

先按 [选择格式化器](../SKILL.md#选择格式化器) 确认本仓确实选用 Oxfmt。多份配置按各自生效范围核对，重叠且归属不明时停在冲突项。保留用户风格、生成文件边界和事故说明，逐项核对旧排除理由。手写 Markdown，尤其高频 `*.prompt.md`，不得因历史、数量大或避免 diff 留在排除项里。Nuxt MDC 文档同样不得整目录忽略。只检查时不安装、不运行项目代码。只做排版时跳过下文所有 rumdl 步骤。

## 根依赖与发现

先核对项目的包管理器、根 `devDependencies` 和锁文件。两款 CLI 按选型在使用它们的项目直接声明，不能借用子包、全局 PATH、扩展内置版本或其他工具碰巧提升的包。

- **Oxfmt**。Oxc 扩展发现根 `node_modules/.bin/oxfmt`。Oxfmt 自行解析匹配当前平台的 `@oxfmt/binding-*`。无需为此提升原生绑定。
- **rumdl**。根 `rumdl` 包通过可选依赖选择 `@rumdl/cli-*`。CLI 能从依赖内部加载它，VS Code 扩展却会查根 `node_modules/@rumdl/cli-<平台>`。两条 CLI 都可运行仍可能回退到内置二进制。

### pnpm 12 安装顺序

1. 安装前核对生命周期脚本、钩子和占用中的语言服务。提升规则变化可能重建依赖目录，先协调再安装。获准安装 rumdl 时，先在项目根 `pnpm-workspace.yaml` 的 `publicHoistPattern` 列表中显式追加带引号的 `"@rumdl/cli-*"`。已有同项则跳过，保留其他规则。若有冲突的否定规则，先核对意图。即使已有 `shamefullyHoist: true` 或通配提升也写清这一项，不收窄旧规则，不为此开启全量提升。仅使用 Oxfmt 时跳过这一步。

   ```yaml
   publicHoistPattern:
     - "@rumdl/cli-*"
   ```

2. 在工作区根执行 `pnpm add -Dw -E oxfmt@0.82.0 rumdl@0.4.1`。非工作区单包执行 `pnpm add -D -E oxfmt@0.82.0 rumdl@0.4.1`。版本为已验证示例，已有锁定沿用项目选定的精确版本，不擅自降级。无需间距时只安装 Oxfmt。不强装某个操作系统的平台包，不引入 Oxlint 或 ESLint。
3. 由 pnpm 更新 `pnpm-lock.yaml`，核对根声明、锁定版本、平台包和无关差异。执行 `pnpm install --frozen-lockfile`。安装失败先检查命令入口和锁文件，禁止直接删除共享目录。
4. 核对根 `node_modules/.bin`、`pnpm exec oxfmt --version` 和启用时的 `pnpm exec rumdl --version`。例如 **Windows x64** 在根目录检查以下两条路径。其他平台按实际系统和架构核对，不将示例写死到配置中。

   ```sh
   node -p "require.resolve('@oxfmt/binding-win32-x64-msvc', {paths:[require.resolve('oxfmt')]})"
   node -p "require('node:fs').realpathSync('node_modules/@rumdl/cli-win32-x64/rumdl.exe')"
   ```

## 接入

1. 撤掉 Prettier 的 format、lint-staged 和 PR 格式化入口，移除已无调用方的旧依赖和配置。保留独立测试或生成器仍引用的 Prettier 包。
2. 将 [Oxfmt 模板](../templates/oxfmtrc.json) 合入根 `.oxfmtrc.json`。Ctrl+S、命令行、暂存和 PR 共用根 `.oxfmtrc.json` 与启用时的根 `.rumdl.toml`，不另建编辑器专属文件，不修改全局自动保存。核对 LF、文件末尾换行和缩进。默认使用 `"sortPackageJson": { "sortScripts": false }`，让所有未忽略的 package.json 共用排序规则，无须列举包目录。已有明确的项目例外时保留并说明。用乱序清单验证 name 前移、scripts 和条件导出顺序不变，普通 JSON 不重排，二次运行无差异。模板保护 Markdown 围栏内容。普通手写文件包括 `tsconfig*.json` 原则上不加入默认忽略；锁文件、生成物和第三方按适用类型保留。有证据冲突则保留并记录。配置迁移不顺带改写存量。
3. Oxfmt 不能直接加载 prettier-plugin-lint-md。需要中英数字间距时将 [rumdl 示例](../templates/rumdl.toml.example) 合入 `.rumdl.toml`。仅启用 MD089，并保留 `force-exclude = true`。删除会盖掉 Git 文件规则的正向 `include`，让 `.gitignore` 负责扫描。用单条共享 glob 排除 mdx、mdown、mkd、mkdn、mdwn、rmd、qmd，并验证 `.md`、`.MD`、`.mdx`、`.MDX` 等大小写。已证实生成物和第三方按适用文件类型做 rumdl 与 Oxfmt 显式双保护，验证显式传入也不会改写。手写 Markdown 和 `*.prompt.md` 应参与排版。已有其他规则时先确认是否保留。链接显示文本、裸网址、强调和行内代码外侧的间距与原插件可能不同。
4. 复用根 `scripts.format`，不另加 `format:package` 或并行排序任务。所有 Rust 分支根 `package.json` 的 `format` 字面量统一为 `rumdl fmt --no-cache . && oxfmt --write .`。参考 [互斥的暂存任务](../templates/lint-staged.oxfmt.mjs)，让 lint-staged 传路径，禁止追加点号。Markdown 组覆盖 `.md` / `.markdown` 大小写，先 rumdl 再 Oxfmt；其余普通文件只跑 `oxfmt --write --no-error-on-unmatched-pattern`。仅排版时批量命令用 `oxfmt --write .`，暂存任务只用 `oxfmt --write --no-error-on-unmatched-pattern`。专项命令保留原范围，例如只处理更新日志时不要改成全仓 `.`。Windows 上 rumdl 不接受位置通配符，使用 `rumdl fmt --no-cache --include "CHANGELOG.md,packages/*/CHANGELOG.md" .`；oxfmt 可用 `oxfmt --write CHANGELOG.md "packages/*/CHANGELOG.md"`，两端都要核对本机命中数。钩子写成 `GIT_NOGLOB_PATHSPECS=1 pnpm exec lint-staged --config ./lint-staged.config.<实际后缀> --concurrent false`。该变量只作用于这次 lint-staged，不改全局。它不是任意 pathspec 的绝对防护；PR 仍须 `--literal-pathspecs`。单用 Oxfmt 或联用 rumdl 均遵守 [同一套钩子与安装规则](../SKILL.md#lint-staged-与-hooks)，仅迁移格式化器不新增或替换 `commit-msg`。
5. 完整初始化按主入口第 6 节安装 [独立 Oxfmt PR 模板](../templates/cloud-pr-oxfmt.yml)。既有 Oxfmt 流程只按该模板核对普通文件候选、Markdown 大小写、先 rumdl、跳过链接与非普通文件、NUL 落盘、坏基线早失败、同仓权限、精确暂存和安全写回。不要把 Prettier 循环体留在 Oxfmt 工作流里，也不要同时运行两套格式化流程。仅排版且没有 `.rumdl.toml` 时跳过 rumdl。旧 Prettier 项目继续使用 [cloud-pr-prettier.yml](../templates/cloud-pr-prettier.yml)。

## 验收

- 重载后对照 `Oxc (Fmt)` 和 `rumdl Language Server` 的实际路径、版本和根依赖。版本相同仍要检查来源。若命中扩展内置、其他环境或系统 PATH，先排查可选依赖、显式提升和路径覆盖，不算验收通过。
- Ctrl+S 是首要路径，交接 init-vscode，并使用同一套根配置。缺少该技能时按工作区权限只列待处理项，不修改全局自动保存，不新增编辑器专属文件。联用 rumdl 时隔离样本先 rumdl 再 Oxfmt，只排版时只跑 Oxfmt，再重复一次。核对结果幂等、中文与数字间距、代码和 URL 保护、忽略文件、JSONC 注释。普通 Markdown、`*.prompt.md` 和 SKILL.md 都测实际保存，再与命令行对比。
- 暂存任务在隔离 Git 目录核对部分暂存与未暂存内容。区分 CLI、扩展和钩子实测，未验证项单列。不得为了验证而在真实仓库提交或触发 PR。获准全量排版和提交后，将空格、换行、表格等存量差异集中为独立的 `style` 提交，不混入配置或业务改动。
- 首次批量写入前，在隔离副本跑真实入口，按 [下游消费验收](verification-playbook.md#7-格式化后的下游消费验收) 识别消费方并重放真实断言。失败则暂停受影响的写入；已获准且必要检查通过才放行。必要测试或 CI 待验、失败时不得报迁移完成。
- Nuxt MDC：表格最后一行若紧贴闭合 `::`，Oxfmt 会把 `::` 排成表格行，后续组件层级错位。先在表格与 `::` 之间补空行，保留故障副本作回归，再用组件层级和属性对照；不要把文档目录加入忽略来回避。
- 全量排版后跑该仓真实构建，再排版一次。构建若生成具体文件，按实证路径保护这些文件，不扩大成整类排除。二次排版不得改写受保护生成物。
