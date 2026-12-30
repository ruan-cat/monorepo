# 从正式入口验证分发依赖的任务

[系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md) · [本组设计](design.md)

与 01、02、04 独立。以正式三根、局部技能及旧版清单各一份快照作为对照，先确认当前 Creator 交付方式。

## 1. 试点批次

- [ ] [修改] `packages/skill-check/tests/dependencies.test.ts` - 1.1 对照完整与裁剪输入，验证缺失必需技能在全集仍报错、局部仍待核。

- [ ] [修改] `packages/skill-check/src/dependencies.ts` - 1.2 显式区分来源完整度，沿用依赖图和诊断，不依赖登记文件存在性决定严格度。

## 2. 主体任务

- [ ] [修改] `packages/skill-check/src/discover.ts` - 2.1 对完整快照从正式根枚举直接入口，保留无入口残留和非法路径的诊断。

- [ ] [修改] `packages/skill-check/src/history.ts` - 2.2 分开取基线树与当前输入，保留历史清单检查和失效路径。

- [ ] [修改] `packages/skill-check/src/github.ts` - 2.3 固定提交枚举完整正式根，保留公共文件校验、私有可见性和限流保护。

- [ ] [修改] `packages/skill-check/src/index.ts` - 2.4 调整清单移除、覆盖不完整及增量跳过判断，防止影响方漏扫。

- [ ] [修改] `packages/skill-check/tests/local.test.ts` - 2.5 覆盖空根、仅删入口留附件、基线有旧清单而当前无清单。

- [ ] [修改] `packages/skill-check/tests/central.test.ts` - 2.6 证明中央固定快照与本地输入一致，私有结果仍脱敏。

- [ ] [修改] `packages/skill-check/tests/dependency-pilot.test.ts` - 2.7 用改名未修引用和已修复对照验证调用方影响。

- [ ] [修改] `packages/skill-check/tests/installation-contract.test.ts` - 2.8 在隔离样本中确认交付入口与源码版本的诊断一致。

- [ ] [修改] `packages/skill-check/README.md` - 2.9 写清完整度、迁移识别、旧格式支持和退出码。

- [ ] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs` - 2.10 通过正式生成器刷新分发物，若交付形式已变先修订此任务，禁止手改生成代码。

## 验证与停止

包内运行 pnpm run typecheck、pnpm run test 和现行交付物一致性检查（基线为 pnpm run creator:bundle 后 pnpm run creator:check）。用固定夹具复核全量断链返回 1、基线不可用返回 2、合法样本通过，单款不可证实不得误报通过或确定缺失。若根识别影响普通仓，停止该切换并保留反例。

达标即停。遇到失败先记录实际输入和反例，仅对有新证据的差距复测。范围内缺项先更新本组工件并严格校验。无新证据或需改变承诺时保留未完成项，不用增加重试次数换取通过。
