# 第 1 阶段任务

开始前记录根版本、锁摘要、干净 SHA 和旧脚本样本，按第三阶段设计核对 before 标签候选。试点仅用隔离安装。 逐条记录命令、结果和提交，跨阶段条件见 [设计](design.md)。发现漏项先按文件补录并重新严格校验。

**启动条件**　用户审核并正式通知后，先按 [Dot 调度和提交约定](design.md) 核对任务分支、输入 SHA、权限和资源，再开试点。所有重任务在 Dot 上执行。末组为过程证据复核，提交检查逐次执行。

交接读 [进度快照](agent-progress.md) 与 [风险索引](agent-findings.md)。本阶段由 Dot A04 审核脚本与提交，审核岗统一使用 Astra，effort = X High。通过后由 Dot 负责人更新任务，Codex 只接收短报。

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
- [ ] [修改] `packages/claude-notifier/src/scripts/remove-task.ts` - 2.7 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
- [ ] [修改] `packages/release-toolkit/src/scripts/sync-github-release.ts` - 2.8 迁移解释器行与用法，隔离模拟外部操作，核对参数和失败退出码。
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
- [ ] [验证] `.github/workflows/ci.yaml` - 4.6 云端重放脚本矩阵，扫描活跃自有调用，逐项解释 peer、模板和历史命中，附可回退 SHA。

## 5. Dot 交接与独立复核

- [x] [验证] `package.json` - 5.1 核对 Dot 只读探针、工具版本、任务分支与基线 SHA，回读唯一批次标记和实际 Astra 清单。
- [ ] [验证] `commitlint.config.cjs` - 5.2 按每组暂存差异预检消息并核对实际提交，复查脚本样本、远端 SHA 和回退点。
