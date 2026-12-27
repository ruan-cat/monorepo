# Monorepo 维护细则

## 技能分发与市场

查阅 [全局指令全文](./global-ai-instructions.md)、[指令维护说明](../ai-plugins/docs/ai-instructions.md) 和 [技能开发指南](../ai-plugins/docs/skills-development.md)。更新分发清单时，先生成并校验 [Registry](../ai-plugins/skill-registry.json)，再生成并校验 [技能目录](../ai-plugins/docs/skills-catalog.md)，最后检查文档链接。

单款技能也可能影响两份清单。先执行下方最后一条只读检查。通过就保留原文件。发现过期时先检查其他会话的源码和清单改动，确认可独立生成后从过期环节开始执行，每步成功再继续。注册表和目录分别是 `ai-plugins/skill-registry.json` 与 `ai-plugins/docs/skills-catalog.md`，不要手改或混入无关条目。

```sh
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs --apply
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs --check
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --apply
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check
```

上述命令读取工作区。获准提交后用 `git diff --cached` 核实源码及对应生成差异都已纳入，再用 `node scripts/check-staged-skills.mjs` 复验当前索引。遇到同条目冲突先保留现场。同步生成物不要求发版或安装。

- `.agents/skills/` 面向本仓任务，`ai-plugins/{common-tools,dev-skills,low-frequency-skill}/skills/` 面向分发。安装后的目录是 `~/.agents/skills/<name>/`。脚本、资源、兜底实现都留在技能自己的目录，命令示例从该目录使用相对路径。分发文档不引用 monorepo 内的 CI、测试、开发期报告或本机绝对路径，设计文档随实现同步。
- MCP 和技能的配置目标分别查 [install-mcp](../ai-plugins/common-tools/skills/install-mcp/SKILL.md) 和 [install-skills](../ai-plugins/common-tools/skills/install-skills/SKILL.md)。未经验证的安装目标只列作候选，分享边界与实装由对应专项技能负责。
- 按 [release-ai-plugins](../ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md) 同步受影响插件版本、registry 与平台清单、安装更新卸载文档及 CHANGELOG。Claude、Cursor、Codex 各自使用其 schema 和安装入口，市场入口分别为 [.claude-plugin](../.claude-plugin/marketplace.json)、[.cursor-plugin](../.cursor-plugin/marketplace.json)、[.agents/plugins](../.agents/plugins/marketplace.json)。用户安装入口见 [AI Plugins 使用总览](../ai-plugins/docs/README.md)。
- 修改市场清单时，取得执行授权后用对应平台的实际 CLI 或官方路径验证，做本地安装冒烟并清理临时市场和插件。没有实装证据时标明未验证。该要求只适用于本 monorepo 的市场维护。

## SKILL.md 的 YAML

- 文件顶部使用 `---` 包围 YAML frontmatter。必填 `name`、`description`、`metadata.author`，作者固定 `github.com/ruan-cat/monorepo`，在 `metadata` 下缩进两格并置于 `version` 及其他键前。适用于仓内自有技能、分发技能与可复制模板。只补作者时保留其他键与版本。
- `name` 用 kebab-case，描述说明功能与触发条件。建议 `metadata.version` 从 `"1.0.0"` 开始，仅因技能变更调整。支持主动调用的技能用 `user-invocable: true`。
- 依赖在 `metadata.dependencies` 声明，用空格分隔的字符串，可用 `>-` 折叠。内部填技能的 `name`，外部填完整 URL。只列必要依赖。正文解释何时使用、如何检查及缺失如何处理，不假定宿主自动安装。禁止数组、顶层 `dependencies`、旧键 `metadata.depends` 和 Tab 缩进。

## npm 包发版

在第 3 步推进 `main` 前，逐包核对 npm 包名和可信发布配置。首次发布或缺少匹配配置的包先走 [人工首发与可信发布登记](#人工首发与可信发布登记)，已有匹配配置的包继续下列流程。

1. **编写 Changeset**。生成更新日志或发版日志即写变更集。确认涉及的包，未指定 major、minor 或 patch 时用问题框确认等级。执行 `pnpm changeset:add --empty`，将新文件改名为 `.changeset/YY-MMDD-英文短横线名.md`。YAML 每包一行，如 `"@ruan-cat/utils": patch`。正文只用有序列表，不加标题。major 写清破坏性变更与迁移方式，minor、patch 各写简短列表。
2. **分类提交并推送 dev**。按 `git-commit` 核对本次代码和变更集，检查暂存差异、待推送提交及授权，推送后比对本地和远端 dev 的 SHA。
3. **推进 main**。先 `pnpm git:fetch`，确认本地 main 与 origin/main 一致、main 是 dev 的祖先且新增历史无合并提交。在干净的 dev 上执行 `pnpm git:dev-2-main`（会切到 main 并使用 `--follow-tags`，有未授权标签时改用 `git -c push.followTags=false push origin dev:main`）。分叉时先处理 rebase 和冲突，不强推。用 `git ls-remote origin refs/heads/main refs/heads/dev` 确认两端指向同一发布提交。
4. **监听发布 PR**。[release.yml](../.github/workflows/release.yml) 仅由 main 推送触发。用 `gh run list --workflow release.yml --commit <SHA>` 定位运行，`gh run watch <运行号> --exit-status` 等待成功。有未消费变更集时，`changesets/action` 用 `pnpm run version` 创建或更新 `changeset-release/main` → `main`，标题和提交说明均为 `📢 publish: release package(s)`。核对 PR 来源、目标、版本及日志差异，记录 `headRefOid`。用 `gh pr checks <PR号> --watch` 等待适用检查通过。若显示 `no checks reported`，核实确无适用或必需检查，记录人工核对结果。检查失败、仍在排队或查询异常时不合并。
5. **仅用 rebase 合并**。执行 `gh pr merge <PR号> --rebase --match-head-commit <已审核的headRefOid>`。若头提交变化，回到第 4 步。确认 PR 已合并，以远端 main 的合并结果为准，按第 4 步监听该提交的新运行，确认 `pnpm release`（`pnpm build && changeset publish`）实际发布了预期包。逐包按下文验收。
6. **取回远端更新**。执行 `pnpm git:fetch`（`git fetch -p`），确认 origin/main 包含本次合并提交，检查此后有无其他推送。
7. **同步并停在 dev**。确认工作区干净且无人并行操作后，执行 `pnpm git:main-2-dev`。该命令重新获取远端 main，只将本地 dev 快进到 origin/main，不推进本地 main，不推送。若有已跟踪文件改动或 dev 有独立提交，命令会停止。用 `git status -sb` 和 `git log --left-right --oneline dev...origin/main` 排查，不自动 stash、重写历史或强推。完整发版收尾另在授权范围内将本地 main 快进到 origin/main，确认 origin/dev 可快进后执行 `git push --no-follow-tags origin dev:dev`，核对本地和远端 main、dev 四个 SHA 一致，最终停在 dev。
8. **删除本次远端临时分支**。确认 PR 已合并、分支未被新 PR 复用且仍指向第 4 步记录的 SHA，执行 `git push --no-follow-tags --force-with-lease=refs/heads/changeset-release/main:<已审核的headRefOid> origin :refs/heads/changeset-release/main`。用 `git ls-remote --heads origin refs/heads/changeset-release/main` 确认查询成功且无输出。已自动删除则只验收，分支已复用或 SHA 变化时禁止删除并说明。缺少删除授权时列为待办，不能宣称已收尾。

### 人工首发与可信发布登记

```mermaid
flowchart TD
  packageExists{"包已在 npm 存在？"}
  trustReady{"当前登记状态？"}
  resolve["由维护者核对现有配置"]
  subgraph human ["维护者在本机操作"]
    firstPublish["构建、预检和发布首版"]
    registerTrust["登记并核对 OIDC"]
  end
  subgraph agent ["Agent 在授权范围内续跑"]
    resume["继续 Changesets 八步"]
    verify["核对流水线和 npm 产物"]
  end
  packageExists -->|"否"| firstPublish
  packageExists -->|"是"| trustReady
  firstPublish --> trustReady
  trustReady -->|"缺失"| registerTrust
  trustReady -->|"匹配"| resume
  trustReady -->|"不匹配或过期"| resolve
  registerTrust -->|"人工确认完成"| resume
  resume --> verify
```

1. **Agent 发版前检查。** 逐包用 `npm view "<包名>" versions --json --registry=https://registry.npmjs.org/` 查询官方仓库。确认包从未发布时，选定首发提交和起始版本，核对包目录中的 `name`、`version`、`repository.url` 和发布文件。包已存在时，跳过首发，仅核对当前版本和已有可信发布配置。遇到权限、网络或配置冲突时，先核实原因再继续。
2. **维护者在本机登录并首发。** 使用已启用 2FA、对目标 scope 和包有发布及设置权限的 npm 账号，亲自在浏览器里完成通行密钥或 2FA 验证。`npm trust` 需要 npm `>=11.15.0`。下面是 `@ruan-cat/docs-enhance@0.1.0` 的历史操作，复用时从本仓根目录开始，替换目标包和路径，逐条确认结果。先登录并确认 `whoami` 显示预期账号。[npm trust 官方文档](https://docs.npmjs.com/cli/v11/commands/npm-trust/)

   ```powershell
   npm login --registry=https://registry.npmjs.org/
   npm whoami --registry=https://registry.npmjs.org/
   Set-Location "packages\docs-enhance"
   pnpm run build
   npm publish --dry-run --access public --registry=https://registry.npmjs.org/
   ```

   `npm publish` 读取当前目录的包。核对 dry run 中的包名、版本和文件，确认构建成功且首发已获授权，再单独执行发布并核对 `latest` 指向首发版本。

   ```powershell
   npm publish --access public --registry=https://registry.npmjs.org/
   npm view "@ruan-cat/docs-enhance" dist-tags --json --registry=https://registry.npmjs.org/
   ```

3. **维护者逐包登记可信发布。** 显式传入包名时，`npm trust` 可从任意目录执行。先用下方对应包的 `list` 命令查看配置，已有匹配配置时直接复用。缺少配置时才运行 `github` 命令，创建后再执行 `list`，核对 `ruan-cat/monorepo`、`release.yml` 和直接发布权限。`--file` 只填文件名 `release.yml`，实际路径为 `.github/workflows/release.yml`。`--yes` 仅确认命令行提示，浏览器验证由维护者完成。已有条目不匹配或已过期时，先交维护者检查，额外确认后才能替换。

   ```powershell
   npm trust github "@ruan-cat/docs-enhance" --repo ruan-cat/monorepo --file release.yml --allow-publish --yes --registry=https://registry.npmjs.org/
   npm trust list "@ruan-cat/docs-enhance" --json --registry=https://registry.npmjs.org/
   npm trust list "@ruan-cat/vitepress-preset-config" --json --registry=https://registry.npmjs.org/
   ```

   历史示例中，`@ruan-cat/vitepress-preset-config` 已发布且已有配置，只查询，跳过首发和创建。新登记须在两天内完成一次成功的 OIDC 发布才能绑定到仓库，安排续跑时同时核对 runner、`id-token: write` 权限和工作流文件名。[npm 可信发布与登记期限](https://docs.npmjs.com/trusted-publishers/#trusted-publisher-configuration-expiry)

4. **交回 Agent 续跑。** 维护者只回报首发包名、精确版本、`latest`、登记目标及权限，报错时提供脱敏摘要。密码、通行密钥、PIN、验证码、认证网址、token 和 `.npmrc` 留在本机。Agent 复查官方仓库、当前分支、尚未消费的变更集及下一个版本，再从八步中尚未完成的一步继续。第 4、5 步都按对应 `main` 提交核对运行日志，发布后按下文验收，并完成已获授权的分支同步与临时分支收尾。

   用 `gh run view <运行号> --log` 核对发布包及认证方式，并用 `npm view "<包名>@<版本>" dist.attestations --json --registry=https://registry.npmjs.org/` 查看来源证明入口，核对其中的工作流、提交和运行号。当前工作流仍配置 `NPM_TOKEN`，应按每次运行的日志和来源证明判断认证方式。缺少证据时，验收只记录自动发布成功。[npm 来源证明](https://docs.npmjs.com/trusted-publishers/#automatic-provenance-generation)

   历史示例随后由 Changesets 通过 OIDC 发布 `@ruan-cat/docs-enhance@0.2.0` 和 `@ruan-cat/vitepress-preset-config@3.3.0`。发布日志明确记录使用可信发布，两个版本的 npm 来源证明均指向同一次 `release.yml` 运行和提交 `059868a0`。[GitHub Actions 发布记录](https://github.com/ruan-cat/monorepo/actions/runs/50732397354)

### npm 标签与验收

[Changesets 配置](../.changeset/config.json) 的 `access: public` 决定公开访问。普通发布包不固定 `publishConfig.tag`。人工首发和后续 Changesets 正式发布均使用 `latest`。预发布或维护旧版本时由当次发布流程显式指定目标标签。

用 `npm view <包名>@<版本> version dist.integrity dist.tarball --registry=https://registry.npmjs.org` 核对精确版本和产物，再用 `npm view <包名> dist-tags --json --registry=https://registry.npmjs.org` 核对目标标签。短暂 404 先重查，标签不符先排查，勿直接重复发布。此工作流不派发后续部署或同步 GitHub Release。

## 构建边界与 Git 钩子

本仓的 [Commitlint 配置](../commitlint.config.cjs) 显式启用 [skillScopes](../configs-package/commitlint-config/README.md#按项目启用技能范围)。例如单改 `.agents/skills/package-linter/SKILL.md` 时用 `📃 docs(package-linter): 补充配置示例`。批量技能维护的聚合名为 `skills`，插件发版为 `ai-plugins`。提交前按 [只读查询步骤](../configs-package/commitlint-config/README.md#只读查询范围) 复核实际暂存文件。

Git 依次运行三个钩子。`pre-commit` 用根目录 `lint-staged.config.js` 处理暂存文件。`commit-msg` 调用 Commitlint 严格校验提交信息，警告也会阻止提交。`post-commit` 在提交成功后处理换行差异。修改范围规则看 Commitlint 配置，修改执行命令才需要更新钩子。

主检出安装时，[根配置](../simple-git-hooks.mjs) 从 [技能模板](../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs) 展开 Worktree 命令。轻量检出无需安装项目依赖，保留本目录的暂存任务和 Commitlint 配置，复用同仓工具。主检出需已准备 lint-staged、rumdl、oxfmt、commitlint 和本地 commitlint-config 及 utils 构建产物。工具缺失、依赖清单不同或配置解析失败时检查原因，不跳过钩子。修改模板和根配置后从主检出重新安装并运行 `tests/init-prettier-git-hooks/root-config.test.ts`。

格式化成功后，[暂存检查](../scripts/check-staged-skills.mjs) 只在本次索引涉及分发技能入口 `SKILL.md`、注册表、目录页或生成脚本时校验。它从当前 Git 索引提取生成所需的文件到独立临时目录，用目录生成器只读复查，再清理副本。不替你生成或暂存文件。即使工作区已修复，漏暂存仍会阻止提交。无关提交跳过，未暂存的技能编辑不会进入检查。

[云端 PR 格式化](../.github/workflows/cloud-pr-prettier.yml) 同样从 `scopes --staged` 的技能和测试匹配结果选择标题范围。调整规则后，按 [两组测试入口](../packages/release-toolkit/src/tests/README.md#技能提交和变更日志) 分别核对提交校验和日志输出。

- Turbo 的 `build` 依赖 `^build`，输出限定在任务自身的 `dist/**`、`.output/**`，禁止可覆盖依赖目录的宽匹配 `**/dist/**`。文档产物为 `.vitepress/dist/` 或 `.vuepress/dist/`。构建错误核对首个报错、SHA、任务命令和文件存在性。
- 发布包自行声明构建用 CLI 与保留的外部运行时导入，验收使用当前 SHA 的完整构建和最终发布入口。不要依赖根 hoist 或某个 `node_modules` 物理路径。
- [ai-plugins/tsconfig.json](../ai-plugins/tsconfig.json) 的 `noCheck` 面向技能模板，`pnpm typecheck:ai-plugins` 只证明配置可解析。真实维护脚本如需类型检查，放独立目录或独立 tsconfig，声明依赖并开启语义检查。
- 钩子由 [simple-git-hooks.mjs](../simple-git-hooks.mjs) 配置，安装走 [技能内脚本](../ai-plugins/common-tools/skills/init-prettier-git-hooks/scripts/install-simple-git-hooks.mjs)，只在主工作区经授权安装，禁止 linked worktree 重装共享钩子。依赖级安装保持关闭。用 `pnpm test:post-commit-hook` 或技能中的 `verify-post-commit-hook.mjs --check-live` 核验。post-commit 只处理本次提交且忽略 CR 后无内容差异的文件，禁止改回无条件恢复。

## Memorix

- 默认不调用 `memorix_session_start` 或 `memorix session start`。只有用户明确要求开会话才运行 `memorix session start --cwd <Git 根的绝对路径>`。
- 恢复上下文时依次用 `memorix resume`、`memorix memory search "<查询>"`、`memorix memory detail <id>`，始终传同一个 `--cwd <Git 根的绝对路径>`。fuzzy-only 视为零命中。
- [use-memorix](../ai-plugins/common-tools/skills/use-memorix/SKILL.md) 是读写、会话交接、归档、检索和健康检查入口。读可直接执行，写入、resolve、handoff 和维护动作须确认后执行。不要把 `MEMORIX_DATA_DIR` 指向项目 `.memorix/`。
