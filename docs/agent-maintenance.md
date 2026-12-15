# Monorepo 维护细则

## 技能分发与市场

查阅 [全局指令全文](./global-ai-instructions.md)、[指令维护说明](../ai-plugins/docs/ai-instructions.md) 和 [技能开发指南](../ai-plugins/docs/skills-development.md)。更新分发清单时，先生成并校验 [Registry](../ai-plugins/skill-registry.json)，再生成并校验 [技能目录](../ai-plugins/docs/skills-catalog.md)，最后检查文档链接。

- `.agents/skills/` 面向本仓任务，`ai-plugins/{common-tools,dev-skills,low-frequency-skill}/skills/` 面向分发。安装后的目录是 `~/.agents/skills/<name>/`。脚本、资源、兜底实现都留在技能自己的目录，命令示例从该目录使用相对路径。分发文档不引用 monorepo 内的 CI、测试、开发期报告或本机绝对路径，设计文档随实现同步。
- MCP 和技能的配置目标分别查 [install-mcp](../ai-plugins/common-tools/skills/install-mcp/SKILL.md) 和 [install-skills](../ai-plugins/common-tools/skills/install-skills/SKILL.md)。未经验证的安装目标只列作候选，分享边界与实装由对应专项技能负责。
- 按 [release-ai-plugins](../ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md) 同步受影响插件版本、registry 与平台清单、安装更新卸载文档及 CHANGELOG。Claude、Cursor、Codex 各自使用其 schema 和安装入口，市场入口分别为 [.claude-plugin](../.claude-plugin/marketplace.json)、[.cursor-plugin](../.cursor-plugin/marketplace.json)、[.agents/plugins](../.agents/plugins/marketplace.json)。用户安装入口见 [AI Plugins 使用总览](../ai-plugins/docs/README.md)。
- 修改市场清单时，取得执行授权后用对应平台的实际 CLI 或官方路径验证，做本地安装冒烟并清理临时市场和插件。没有实装证据时标明未验证。该要求只适用于本 monorepo 的市场维护。

## SKILL.md 的 YAML

- 文件顶部使用 `---` 包围 YAML frontmatter。必填 `name`、`description`、`metadata.author`，作者固定 `github.com/ruan-cat/monorepo`，在 `metadata` 下缩进两格并置于 `version` 及其他键前。适用于仓内自有技能、分发技能与可复制模板。只补作者时保留其他键与版本。
- `name` 用 kebab-case，描述说明功能与触发条件。建议 `metadata.version` 从 `"1.0.0"` 开始，仅因技能变更调整。支持主动调用的技能用 `user-invocable: true`。
- 依赖在 `metadata.dependencies` 声明，用空格分隔的字符串，可用 `>-` 折叠。内部填技能的 `name`，外部填完整 URL。只列必要依赖。正文解释何时使用、如何检查及缺失如何处理，不假定宿主自动安装。禁止数组、顶层 `dependencies`、旧键 `metadata.depends` 和 Tab 缩进。

## npm 包发版

1. 生成更新日志或发版日志时，先确定包及 major、minor 或 patch。用 `pnpm changeset:add --empty` 创建 `.changeset/YYYY-MM-DD-英文短横线名.md`，YAML 记录包与等级，正文用有序列表，不加标题。major 写明破坏性变更。
2. 获得对应发布授权后提交并推送变更集，用 `pnpm git:dev-2-main` 推进 `main`。[release.yml](../.github/workflows/release.yml) 只在推送 `main` 时执行，与 npm 可信发布配置绑定。
3. 有未消费变更集时，`changesets/action` 使用 `pnpm run version` 创建 `changeset-release/main` PR，标题和提交说明均为 `📢 publish: release package(s)`。等待检查通过，仅用 `gh pr merge --rebase` 合并。
4. 随后的主分支运行通过 `pnpm release` 执行构建及发布。配置见 [.changeset/config.json](../.changeset/config.json)，公开包默认使用 `beta` tag。此工作流到 Changesets 为止，不派发后续部署或同步 GitHub Release。
5. 用 `pnpm git:fetch` 获取远端更新，`pnpm git:main-2-dev` 同步并停在 `dev`。清理远端时仅处理本次的 `changeset-release/main`。

## 构建边界与 Git 钩子

- Turbo 的 `build` 依赖 `^build`，输出限定在任务自身的 `dist/**`、`.output/**`，禁止可覆盖依赖目录的宽匹配 `**/dist/**`。文档产物为 `.vitepress/dist/` 或 `.vuepress/dist/`。构建错误核对首个报错、SHA、任务命令和文件存在性。
- 发布包自行声明构建用 CLI 与保留的外部运行时导入，验收使用当前 SHA 的完整构建和最终发布入口。不要依赖根 hoist 或某个 `node_modules` 物理路径。
- [ai-plugins/tsconfig.json](../ai-plugins/tsconfig.json) 的 `noCheck` 面向技能模板，`pnpm typecheck:ai-plugins` 只证明配置可解析。真实维护脚本如需类型检查，放独立目录或独立 tsconfig，声明依赖并开启语义检查。
- 钩子由 [simple-git-hooks.mjs](../simple-git-hooks.mjs) 配置，安装走 [技能内脚本](../ai-plugins/common-tools/skills/init-prettier-git-hooks/scripts/install-simple-git-hooks.mjs)，只在主工作区经授权安装，禁止 linked worktree 重装共享钩子。依赖级安装保持关闭。用 `pnpm test:post-commit-hook` 或技能中的 `verify-post-commit-hook.mjs --check-live` 核验。post-commit 只处理本次提交且忽略 CR 后无内容差异的文件，禁止改回无条件恢复。

## Memorix

- 默认不调用 `memorix_session_start` 或 `memorix session start`。只有用户明确要求开会话才运行 `memorix session start --cwd <Git 根的绝对路径>`。
- 恢复上下文时依次用 `memorix resume`、`memorix memory search "<查询>"`、`memorix memory detail <id>`，始终传同一个 `--cwd <Git 根的绝对路径>`。fuzzy-only 视为零命中。
- [use-memorix](../ai-plugins/common-tools/skills/use-memorix/SKILL.md) 是读写、会话交接、归档、检索和健康检查入口。读可直接执行，写入、resolve、handoff 和维护动作须确认后执行。不要把 `MEMORIX_DATA_DIR` 指向项目 `.memorix/`。
