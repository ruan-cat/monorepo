# 阮喵喵 monorepo

本仓使用 pnpm workspace 和 Turbo。Node.js 要求 `>=24.24.0`，pnpm 版本以根 [package.json](package.json) 的 `packageManager` 为准。

- [packages](packages/) 放发布包，[configs-package](configs-package/) 放共享配置，[vite-plugins](vite-plugins/) 放 Vite 插件，[demos](demos/) 放示例。工作区边界以 [pnpm-workspace.yaml](pnpm-workspace.yaml) 为准。内部依赖用 `workspace:^`，新包及包配置按 [package-linter](.agents/skills/package-linter/SKILL.md)。
- `.claude/agents/` 只在仓库根。子包脚本需要定位根目录时，使用 [@ruan-cat/utils/monorepo](packages/utils/src/monorepo/index.ts) 的 `findMonorepoRoot()`。代码中使用 `tinyglobby`。
- [.agents/skills](.agents/skills/) 是仓内技能，[ai-plugins](ai-plugins/) 是对外分发源码，包含用于示例的 TypeScript 模板。真实包和模板有不同的构建和校验入口。

## 日常命令

- 安装 `pnpm install`，构建 `pnpm build`，文档构建 `pnpm build:docs`，完整构建 `pnpm ci`。
- `pnpm test` 启动 Vitest UI（端口 4000），`pnpm format` 格式化仓库。包内 Vitest 用例放该包的 `tests/` 或 `src/tests/`，命名 `*.test.ts`。
- `pnpm automd` 更新文档，`pnpm automd:all` 处理包。提交信息由 Commitlint 校验，`pnpm commit` 提供交互入口。
- npm 包发版必须按 [八步流程](docs/agent-maintenance.md#npm-包发版) 执行。[Changesets 工作流](.github/workflows/release.yml) 从 `main` 开发布 PR，仅用 rebase 合并。发布后核验 npm 产物与标签、同步并停在 `dev`、删除本次远端临时分支。推送、合并、发包、删分支和部署须有本轮对应授权，未完成项明确列出。

## 仓内约束和入口

- 新建、维护技能或收到技能误触发、漏步骤、越界、假完成反馈时，主动用仓内 [ruancat-skill-creator](ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md#何时维护-creator-自身) 判断问题归属，收尾前核对是否需同步修正规则和回归题。改动分发技能后运行 `python -X utf8 -B tests/ruancat-skill-creator/review_changes.py` 和 `python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator`。纯发版跳过语义复盘。
- 分发技能改动收尾前，从仓库根运行 `node ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs --check`，坏源码会阻断。再运行 `node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --apply` 和 `--check`。目录过期可补生成并报告，不阻断发布，也不因此重复升版；不要求将生成目录与源码同步提交。
- 修改分发技能时，脚本和资源放技能目录内，安装命令用相对路径。`SKILL.md` 的 `metadata.author` 固定 `github.com/ruan-cat/monorepo`，依赖用 `metadata.dependencies` 字符串。详见 [技能分发与 YAML](docs/agent-maintenance.md)。
- 插件市场维护走 [release-ai-plugins](ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md)。Claude、Cursor、Codex 市场清单独立维护，按对应平台校验并同步安装、更新、卸载说明。
- 发布包自行声明所用 CLI 与运行时依赖，Turbo 输出限定在各任务的产物目录。技能模板的 `noCheck` 配置只供解析检查。Git 钩子在主工作区维护，安装和防覆盖要求见 [构建与钩子](docs/agent-maintenance.md#构建边界与-git-钩子)。
- OpenSpec 使用本机全局技能并遵循 [本仓补充规则](ai-plugins/dev-skills/skills/use-openspec/SKILL.md)。已解决事故见 [事故索引](docs/incidents/README.md)，新增案例用 `record-bug-fix-memory` 独立存档。受命写的报告放 [docs/reports](docs/reports/)，文件名用 `YY-MMDD-英文短横线名.md`，开头注明 Agent 和模型，日志块标记 `log`。
- Memorix 默认只读恢复，不自动开会话。CLI 用同一 Git 根路径。具体命令与写入边界见 [Memorix](docs/agent-maintenance.md#memorix)。
