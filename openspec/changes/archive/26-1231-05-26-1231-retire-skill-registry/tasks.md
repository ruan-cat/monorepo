# 退役 Registry 并保留一键发布的任务

[系列交接与实施顺序](../26-1231-01-26-1231-query-skills-from-github/handoff.md) · [本组设计](design.md)

依赖 01～04，先核对交接页中四项切换证据。先在隔离环境准备替代方案，迁移缺口只阻止最终撤除。

## 1. 试点批次

- [x] [修改] `tests/release-ai-plugins/complete-release.test.ts` - 1.1 用模拟回执覆盖无登记表、目录待补、错误 SHA、必需检查失败、双机部分失败和只恢复缺口。

- [x] [修改] `tests/init-prettier-git-hooks/root-config.test.ts` - 1.2 验证无 JSON 的真实暂存索引，目录滞后可提示，坏入口、冲突与越界仍拦截。

- [x] [修改] `tests/release-ai-plugins/skill-transitions.test.ts` - 1.3 让改名和迁移夹具脱离旧工作流文件，保留两种 PowerShell 的旧调用保护。

## 2. 主体任务

- [x] [修改] `.github/workflows/ci.yaml` - 2.1 承接必要结论及原 PR、dev 触发覆盖，保持 Creator、双 PowerShell、依赖、指令、提交测试，避免隐式重引 Router 发布等待。

- [x] [修改] `.github/workflows/skill-router-mcp.yml` - 2.2 让 Router 自身验证可独立报告，保留受影响的直接验证入口。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/complete-release.mjs` - 2.3 按完整 SHA 等待替代结论，检查必要任务未漏跑，保留双机、Magpie、main、Codex 及恢复回执。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1` - 2.4 取消旧工作流文本、生成器和登记文件的强制契约；保留版本与市场一致性，目录故障可补。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/check-release-catalog.mjs` - 2.5 从审阅提交验证真实入口，区分待刷新和阻断，去除旧文件提取。

- [x] [修改] `scripts/check-staged-skills.mjs` - 2.6 检查暂存内容，包含仅新增附件形成的无入口目录；取消登记表和目录新鲜度的提交前置要求。

- [x] [修改] `commitlint.config.cjs` - 2.7 清除过渡期派生 JSON 路径，保留旧提交可解释性及目录归属。

- [x] [修改] `.oxfmtrc.json` - 2.8 移除退役文件专属配置，保留生成目录格式约定。

- [x] [修改] `tests/release-ai-plugins/version-coherence.test.ts` - 2.9 直接从入口核对版本与市场声明。

- [x] [修改] `tests/release-ai-plugins/changelog-same-version.test.ts` - 2.10 去掉对旧生成器和旧工作流的夹具依赖，保留相同版本处理。

- [x] [修改] `tests/release-ai-plugins/use-other-model-package.test.ts` - 2.11 用来源快照核验指定包范围及无关项未变，覆盖 3.5 有表与无表两种项目。

- [x] [修改] `tests/init-prettier-git-hooks/skill-behavior.test.ts` - 2.12 从有效入口核实技能版本，保留模板隔离。

- [x] [修改] `tests/cleanup-agent-resources/worktree-cleanup.test.ts` - 2.13 按实际正式入口检验唯一分发来源。

- [x] [修改] `tests/use-memorix/release-surface.test.ts` - 2.14 在源码集合中核实旧 ID 退出、新 ID 存在。

- [x] [修改] `tests/use-memorix/cutover-scope.mjs` - 2.15 更新现行范围路径，保留历史验证语义。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md` - 2.16 修订触发、快速入口、恢复步骤和发布检查表，保留原个人默认动作。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/README.md` - 2.17 说明破坏性迁移、替代命令及回退。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/full-skill-release-workflow.md` - 2.18 同步必需门禁与回执，保留个人交付、信任、复查及回收。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/release-contract.md` - 2.19 明确新旧入口切换、只验源码与目录补做协议。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/evals/triggers.json` - 2.20 替换退役命令触发题，覆盖旧入口迁移咨询。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/evals/evals.json` - 2.21 加入普通发布、只读预检与中断不重发的对照题。

- [x] [修改] `AGENTS.md` - 2.22 替换旧的双生成物同步提交要求及阻断条件，写明新来源检查边界。

- [x] [修改] `docs/agent-maintenance.md` - 2.23 更新检查、交付、独立补目录与旧版本恢复入口，保留 npm 八步。

- [x] [核对] `ai-plugins/docs/use-vercel-skills-install.md` - 2.24 确认原地址仍能直达目录并保留安装示例，链接未失效则不改文件。

- [x] [修改] `ai-plugins/low-frequency-skill/README.md` - 2.25 校准低频技能发现说明，不改变按需安装。

- [x] [修改] `agent-findings.md` - 2.26 记录可见外部调用方、必需检查设置、旧脚本升级、迁移通知与回滚依据，未知范围如实标注。

- [x] [删除] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.ps1` - 2.27 移除旧包装命令，确保旧调用方已迁移。

- [x] [删除] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs` - 2.28 移除 JSON 生成命令，不删除共享源码读取器。

- [x] [删除] `.github/workflows/ai-plugins-skill-registry-check.yml` - 2.29 仅在新结论和分支保护就绪后退役。

- [x] [删除] `ai-plugins/skill-registry.json` - 2.30 确认现行读取方全部切换，与门禁改动同批撤除。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs` - 2.31 将 04 读取器暴露为只读 --check 命令，复用相同根目录与异常诊断。

- [x] [修改] `packages/skill-check/tests/dependency-pilot.test.ts` - 2.32 旧格式样本在测试内显式构造，无清单样本不得读取已删除文件。

- [x] [修改] `packages/skill-check/tests/installation-contract.test.ts` - 2.33 隔离发布脚本使用与生产一致的工作流、提交和任务回执，保留外部操作拦截。

## 3. 切换前补齐的调用方与验收

- [x] [修改] `README.md` - 3.1 移除首页对退役 JSON 的公开承诺，保留人读导航并说明程序使用者的迁移入口。

- [x] [修改] `tests/release-ai-plugins/skill-catalog.test.ts` - 3.2 在 04 基础上切换暂存与发布断言，保留独立检查失败、坏源码阻断及候选页完整性。

- [x] [修改] `tests/release-ai-plugins/skill-navigation.test.ts` - 3.3 分开验证实际导航、候选页与已提交旧页。覆盖缺页和改名前老链接，普通断链必须继续失败。

- [x] [修改] `scripts/check-links.mjs` - 3.4 在真实钩子中区分已证实的派生目录滞后与普通断链；只有复现拦截才调整，保留 Git 输入边界、其他链接判定与独立目录错误。

- [x] [修改] `ai-plugins/common-tools/skills/use-other-model/SKILL.md` - 3.5 有登记表的项目仍双向核对，无表项目改用同一 Git 树与实际入口独立对照，不削弱指令分发验收。

- [x] [核对] `tests/use-memorix/commands/task-11.txt` - 3.6 若仍作为可执行命令输入则替换废弃命令并验证调用者，纯历史记录保持不变。

- [x] [核对] `agent-progress.md` - 3.7 分开记录替代检查的实际结论、保护设置、切换候选、分机回执和最终发布状态，业务未验不可勾。

- [x] [修改] `docs/incidents/26-1226-skill-registry-drift.md` - 3.8 把事故中的旧文件链接固定到当时的 Git 快照。

- [x] [修改] `docs/plan/26-1215-local-skill-maintenance/handoff.md` - 3.9 更新工作流交接链接和职责说明。

## 检查点与分工

- **L1 · 1.1～1.3**。先核对四组交付依据。主代理冻结必要结论和故障预期。发布回执、索引、迁移夹具分轮派给中档。尚未切换而预期失败的测试先记录，不能提前勾选。
- **L2 · 2.26 前置，2.1～2.25 及 3.1～3.6 准备**。核查调用和保护配置后先让替代检查与旧检查并存。中档可按文件分两批处理 2.9～2.15 的夹具与 3.2～3.3 的目录对照。文档在契约冻结后处理。主代理独占运行与发布脚本、钩子和 CI，独立复核回执及实测触发范围。
- **L3 · 2.27～2.30 及前述入口最终切换**。四组和新检查齐备后，主代理在同一受审候选切换强制引用、测试及删除。前置准备未生效的任务至此才可勾选。独立复核候选与回滚路径，不能先推送半套删除。
- **L4 · 3.7**。获准才执行真实交付，分行保留 dev、必要检查、Windows、莱卡云、Magpie、main Release、Codex、线程及保留结果。先查状态再补缺口。按本次要求保留工作树和分支，不执行自动回收。

## 验证与停止

先用 git grep 核查活动路径，区分历史证据、旧配置兼容夹具与仍在读取的消费者。按现行规则预演切换，验证旧版与候选版各自能从对应完整提交恢复。根目录运行 pnpm exec vitest run --config tests/vitest.config.ts tests/release-ai-plugins tests/init-prettier-git-hooks，补跑 tests/cleanup-agent-resources/vitest.config.ts 下的 worktree-cleanup、根 tests/vitest.config.ts 下的 use-memorix 及 node scripts/check-links.mjs。对照新 CI 必需项和故障注入，未测项单列。Creator 从根运行 `python -X utf8 -B tests/ruancat-skill-creator/review_changes.py` 与 `python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator`。真实发布只在实施阶段按届时授权验证；一次真实回执可复用，不反复发布测速。

达标即停。遇到失败先记录实际输入和反例，仅对有新证据的差距复测。范围内缺项先更新本组工件并严格校验。无新证据或需改变承诺时保留未完成项，不用增加重试次数换取通过。
