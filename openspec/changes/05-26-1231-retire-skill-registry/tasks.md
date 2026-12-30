# 退役 Registry 并保留一键发布的任务

[系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md) · [本组设计](design.md)

依赖 01～04，先核对交接页中四项切换证据。先在隔离环境准备替代方案，迁移缺口只阻止最终撤除。

## 1. 试点批次

- [ ] [修改] `tests/release-ai-plugins/complete-release.test.ts` - 1.1 用模拟回执覆盖无登记表、目录待补、错误 SHA、必需检查失败、双机部分失败和只恢复缺口。

- [ ] [修改] `tests/init-prettier-git-hooks/root-config.test.ts` - 1.2 验证无 JSON 的真实暂存索引，目录滞后可提示，坏入口、冲突与越界仍拦截。

- [ ] [修改] `tests/release-ai-plugins/skill-transitions.test.ts` - 1.3 让改名和迁移夹具脱离旧工作流文件，保留两种 PowerShell 的旧调用保护。

## 2. 主体任务

- [ ] [修改] `.github/workflows/ci.yaml` - 2.1 承接必要结论及原 PR、dev 触发覆盖，保持 Creator、双 PowerShell、依赖、指令、提交测试，避免隐式重引 Router 发布等待。

- [ ] [修改] `.github/workflows/skill-router-mcp.yml` - 2.2 让 Router 自身验证可独立报告，保留受影响的直接验证入口。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/complete-release.mjs` - 2.3 按完整 SHA 等待替代结论，检查必要任务未漏跑，保留双机、Magpie、main、Codex 及恢复回执。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1` - 2.4 取消旧工作流文本、生成器和登记文件的强制契约；保留版本与市场一致性，目录故障可补。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/check-release-catalog.mjs` - 2.5 从审阅提交验证真实入口，区分待刷新和阻断，去除旧文件提取。

- [ ] [修改] `scripts/check-staged-skills.mjs` - 2.6 直接检查索引来源，取消登记表和目录新鲜度的提交前置要求。

- [ ] [修改] `commitlint.config.cjs` - 2.7 清除过渡期派生 JSON 路径，保留旧提交可解释性及目录归属。

- [ ] [修改] `.oxfmtrc.json` - 2.8 移除退役文件专属配置，保留生成目录格式约定。

- [ ] [修改] `tests/release-ai-plugins/version-coherence.test.ts` - 2.9 直接从入口核对版本与市场声明。

- [ ] [修改] `tests/release-ai-plugins/changelog-same-version.test.ts` - 2.10 去掉对旧生成器和旧工作流的夹具依赖，保留相同版本处理。

- [ ] [修改] `tests/release-ai-plugins/use-other-model-package.test.ts` - 2.11 用来源快照核验指定包范围及无关项未变。

- [ ] [修改] `tests/init-prettier-git-hooks/skill-behavior.test.ts` - 2.12 从有效入口核实技能版本，保留模板隔离。

- [ ] [修改] `tests/cleanup-agent-resources/worktree-cleanup.test.ts` - 2.13 按实际正式入口检验唯一分发来源。

- [ ] [修改] `tests/use-memorix/release-surface.test.ts` - 2.14 在源码集合中核实旧 ID 退出、新 ID 存在。

- [ ] [修改] `tests/use-memorix/cutover-scope.mjs` - 2.15 更新现行范围路径，保留历史验证语义。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md` - 2.16 修订触发、快速入口、恢复步骤和发布检查表，保留原个人默认动作。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/README.md` - 2.17 说明破坏性迁移、替代命令及回退。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/full-skill-release-workflow.md` - 2.18 同步必需门禁与回执，保留个人交付、信任、复查及回收。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/release-contract.md` - 2.19 明确新旧入口切换、只验源码与目录补做协议。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/evals/triggers.json` - 2.20 替换退役命令触发题，覆盖旧入口迁移咨询。

- [ ] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/evals/evals.json` - 2.21 加入普通发布、只读预检与中断不重发的对照题。

- [ ] [修改] `AGENTS.md` - 2.22 替换旧的双生成物同步提交要求及阻断条件，写明新来源检查边界。

- [ ] [修改] `docs/agent-maintenance.md` - 2.23 更新检查、交付、独立补目录与旧版本恢复入口，保留 npm 八步。

- [ ] [核对] `ai-plugins/docs/use-vercel-skills-install.md` - 2.24 确认原地址仍能直达目录并保留安装示例，链接未失效则不改文件。

- [ ] [修改] `ai-plugins/low-frequency-skill/README.md` - 2.25 校准低频技能发现说明，不改变按需安装。

- [ ] [修改] `agent-findings.md` - 2.26 记录可见外部调用方、必需检查设置、旧脚本升级、迁移通知与回滚依据，未知范围如实标注。

- [ ] [删除] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.ps1` - 2.27 移除旧包装命令，确保旧调用方已迁移。

- [ ] [删除] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs` - 2.28 移除 JSON 生成命令，不删除共享源码读取器。

- [ ] [删除] `.github/workflows/ai-plugins-skill-registry-check.yml` - 2.29 仅在新结论和分支保护就绪后退役。

- [ ] [删除] `ai-plugins/skill-registry.json` - 2.30 确认现行读取方全部切换，与门禁改动同批撤除。

## 验证与停止

先用 git grep 核查活动路径，区分历史证据、旧配置兼容夹具与仍在读取的消费者。按现行规则预演切换，验证旧版与候选版各自能从对应完整提交恢复。根目录运行 pnpm exec vitest run --config tests/vitest.config.ts tests/release-ai-plugins tests/init-prettier-git-hooks，补跑实际受影响的资源清理和 Memorix 用例及 Creator 两项检查。对照新 CI 必需项和故障注入，未测项单列。Creator 从根运行 `python -X utf8 -B tests/ruancat-skill-creator/review_changes.py` 与 `python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator`。真实发布只在实施阶段按届时授权验证；一次真实回执可复用，不反复发布测速。

达标即停。遇到失败先记录实际输入和反例，仅对有新证据的差距复测。范围内缺项先更新本组工件并严格校验。无新证据或需改变承诺时保留未完成项，不用增加重试次数换取通过。
