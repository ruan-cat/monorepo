# 第 1 阶段任务

开始前记录根版本、锁摘要、干净 SHA 和旧脚本样本，按第三阶段设计核对 before 标签候选。试点仅用隔离安装。 逐条记录命令、结果和提交，跨阶段条件见 [设计](design.md)。发现漏项先按文件补录并重新严格校验。

**执行交接**　2026-12-26 起由本地 Codex 统筹，Astra X High 并行实测与交叉复核。Windows 使用独立检出，Linux 使用现有 PR 检查。继续工作前比对远端提交、[进度快照](agent-progress.md) 和 [风险索引](agent-findings.md)。

## 1. 试点批次

- [x] [修改] `packages/claude-notifier/package.json` - 1.1 声明 vite-plus 并替换六条 CLI 测试命令，仅运行帮助验证参数传递。
- [x] [修改] `tests/git-commit/inspect.test.mjs` - 1.2 替换 tsImport，显式注册一次并动态导入，运行 node --test tests/git-commit/inspect.test.mjs 比较两套提交类型。

## 2. 工作区脚本

- [x] [修改] `package.json` - 2.1 声明本地 vite-plus，迁移 clear 和 create-code-workspace，另核对实际入口 `.vscode/settings.json` 的 Code Runner 参数和路径引号，在隔离目录验证正常与失败路径后撤根 tsx。
- [x] [修改] `packages/release-toolkit/package.json` - 2.2 声明本地 vite-plus，用 vpx 运行 test，检查 changelog 样本与退出码。
- [x] [修改] `packages/utils/package.json` - 2.3 声明本地 vite-plus，用 vpx 迁移移动输出命令，只在临时目录核对文件位置。
- [x] [修改] `packages/vercel-deploy-tool/package.json` - 2.4 声明本地 vite-plus，用 vpx 迁移开发及 dotenvx 配置命令，使用模拟环境核对两份变量文件优先级，禁用部署。
- [x] [验证] `packages/generate-code-workspace/package.json` - 2.5 查证可选 peer 的消费者，分别安装带与不带 tsx 的样本，保留兼容性并记录结论。
- [x] [修改] `scripts/sync-github-release.ts` - 2.6 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
- [x] [修改] `packages/claude-notifier/src/scripts/remove-task.ts` - 2.7 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
- [x] [修改] `packages/release-toolkit/src/scripts/sync-github-release.ts` - 2.8 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
- [x] [修改] `packages/release-toolkit/src/tests/run-tests.ts` - 2.9 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
- [x] [修改] `packages/release-toolkit/src/tests/simple-test.ts` - 2.10 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
- [x] [修改] `packages/release-toolkit/src/tests/test-changelog-plugin.ts` - 2.11 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
- [x] [修改] `packages/claude-notifier/README.md` - 2.12 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `packages/generate-code-workspace/README.md` - 2.13 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `packages/release-toolkit/README.md` - 2.14 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `packages/release-toolkit/src/tests/README.md` - 2.15 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `packages/skill-check/README.md` - 2.16 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.md` - 2.17 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `packages/vercel-deploy-tool/README.md` - 2.18 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。

## 3. 独立分发脚本

- [x] [修改] `ai-plugins/common-tools/scripts/parse-hook-data.ts` - 3.1 迁移解释器或用法，隔离安装后用离线夹具核对帮助、输入和错误，禁止真实写入。
- [x] [修改] `ai-plugins/common-tools/scripts/transcript-reader.ts` - 3.2 迁移解释器或用法，隔离安装后用离线夹具核对帮助、输入和错误，禁止真实写入。
- [x] [修改] `ai-plugins/common-tools/skills/pr-ruancat-repo/references/batch-pr-script.ts` - 3.3 迁移解释器或用法，隔离安装后用离线夹具核对帮助、输入和错误，禁止真实写入。
- [x] [修改] `ai-plugins/common-tools/skills/sync-local-global-agents-skills/scripts/audit-memorix-skills.ts` - 3.4 迁移解释器或用法，隔离安装后用离线夹具核对帮助、输入和错误，禁止真实写入。
- [x] [修改] `ai-plugins/common-tools/skills/sync-local-global-agents-skills/scripts/sync.ts` - 3.5 迁移解释器或用法，隔离安装后用离线夹具核对帮助、输入和错误，禁止真实写入。
- [x] [修改] `ai-plugins/common-tools/skills/use-memorix/scripts/install-mcp.ts` - 3.6 迁移解释器或用法，隔离安装后用离线夹具核对帮助、输入和错误，禁止真实写入。
- [x] [修改] `ai-plugins/low-frequency-skill/skills/clean-vercel-deployment-storage/src/cli.ts` - 3.7 迁移解释器或用法，隔离安装后用离线夹具核对帮助、输入和错误，禁止真实写入。
- [x] [修改] `ai-plugins/common-tools/README.md` - 3.8 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `ai-plugins/common-tools/skills/pr-ruancat-repo/SKILL.md` - 3.9 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `ai-plugins/common-tools/skills/pr-ruancat-repo/references/workflow-and-template.md` - 3.10 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `ai-plugins/common-tools/skills/sync-local-global-agents-skills/README.md` - 3.11 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `ai-plugins/common-tools/skills/sync-local-global-agents-skills/SKILL.md` - 3.12 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [修改] `ai-plugins/low-frequency-skill/skills/clean-vercel-deployment-storage/SKILL.md` - 3.13 同步仍生效的运行命令与前置条件，在独立样本核对路径和参数；保留历史示例。
- [x] [验证] `ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md` - 3.14 依据源码归属核对回归题，运行 python -X utf8 -B tests/ruancat-skill-creator/review_changes.py 和 python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator，记录结果。

## 4. 自动化与交接

- [x] [修改] `.github/workflows/skill-check.yml` - 4.1 替换 public 与 private 预加载命令，用可信夹具验证两条分支及退出码。
- [x] [修改] `.github/actions/setup-monorepo/action.yml` - 4.2 移除全局 tsx，在清洁 PATH 验证所有工作流调用可解析。
- [x] [修改] `pnpm-lock.yaml` - 4.3 由 pnpm 同步本阶段依赖，冻结重装并排除无关升级。
- [x] [核查] `packages/vercel-deploy-tool/src/docs/ci/simple-github-workflow.yaml` - 4.4 核对对外示例的全局 tsx 要求，按真实消费者依赖更新说明，静态核对命令和安装顺序。
- [x] [核查] `packages/vercel-deploy-tool/src/docs/ci/github-workflow-with-turbo.yaml` - 4.5 核对 Turbo 示例的运行前置条件，验证示例未依赖仓库全局工具。
- [x] [验证] `.github/workflows/ci.yaml` - 4.6 云端重放脚本矩阵，扫描活跃自有调用，逐项解释 peer、模板和历史命中，附可回退 SHA。

## 5. 交接与独立复核

- [x] [验证] `package.json` - 5.1 核对 Dot 只读探针、工具版本、任务分支与基线 SHA，回读唯一批次标记和实际 Astra 清单。
- [x] [验证] `commitlint.config.cjs` - 5.2 按每组暂存差异预检消息并核对实际提交，复查脚本样本、远端 SHA 和回退点。

## 6. 跨入口复审

- [x] [验证] `packages/claude-notifier/src/scripts/remove-task.ts` - 6.1 检查导入副作用、直接执行、无效状态和未匹配目标。仅使用隔离状态文件。
- [x] [验证] `packages/release-toolkit/src/scripts/sync-github-release.ts` - 6.2 对照仓内脚本、包外解释器和链接入口，核查独立分发的 CLI 行为与文档，不执行发布或真实删除。
- [x] [修改] `packages/skill-check/src/central.ts` - 6.3 修复中央巡检、Creator 生成器和 release-toolkit 的 changelog 测试通过目录链接运行时静默退出的问题，核对仅导入时无副作用。

### 跨入口实测（基线 24a7f81d，含本地复审）

- 用临时目录隔离通知状态。原来仅导入就删除任务并退出，现在导入返回且内容不变，直接执行只删除所选任务。vpx 1.12.0 和 tsx 4.21.0 在含中文、空格的目录链接中，匹配任务退出 0，损坏状态退出 1 且不改原文。用 `pnpm --filter @ruan-cat/claude-notifier run test` 回归。
- 发布同步的链接执行与普通执行均在无令牌时退出 1，导入不触发同步。原 5 项测试通过。Vercel 清理模板保留独立 tsx 用法，`tests/clean-vercel-deployment-storage/execute.test.ts` 11 项模拟测试通过，未访问真实服务。
- Creator 生成器传非法参数、中央巡检缺可信环境、changelog 测试在无 Git 历史的目录执行，原来通过链接均静默退出 0。改用 Node 主入口判断后，普通路径与链接路径分别一致返回 2、2、1，单独导入均返回 0。Skill Check 分发和中央巡检共 46 项通过。
