# 从源码独立刷新 GitHub 技能目录的任务

[系列交接与实施顺序](../26-1231-01-26-1231-query-skills-from-github/handoff.md) · [本组设计](design.md)

可并行开发。04 交付可独立运行的生成能力，旧发布仍按现行规则检查，待 05 一次切换全部强制入口。

## 1. 试点批次

- [x] [修改] `tests/release-ai-plugins/skill-catalog.test.ts` - 1.1 构造无 JSON、改名、危险描述、目录过期和无效来源样本，预期从手工小清单核对。

- [x] [新增] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs` - 1.2 提取只读入口发现和解析，保留唯一性、字段、普通文件、路径及依赖检查，返回内存数据。

## 2. 主体任务

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs` - 2.1 过渡期复用读取器，对比旧输出无漂移，05 退役该入口。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/render-skill-catalog.mjs` - 2.2 保持原排序、描述和转义，页头改为正式来源与维护入口。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs` - 2.3 分离只读检查、显式生成和回读，移除生成目录时对 JSON 的依赖。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/check-release-catalog.mjs` - 2.4 将读取器纳入固定 SHA 取样，区分来源失败与目录待刷新，保留过渡期必需检查。

- [x] [修改] `scripts/check-staged-skills.mjs` - 2.5 过渡期一并提取读取器，保持索引隔离及 05 之前的清单核验。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1` - 2.6 过渡期识别新读取器与目录 CLI，保持旧清单独立检查，避免更换目录入口时误放行。

- [x] [修改] `tests/release-ai-plugins/skill-navigation.test.ts` - 2.7 按独立源码集合核对导航、唯一性和链接，保留旧安装文档入口。

- [x] [修改] `ai-plugins/docs/skills-catalog.md` - 2.8 用正式入口重新生成并回读，禁止手工补项。

- [x] [修改] `ai-plugins/docs/README.md` - 2.9 标明独立刷新方式、旧页识别和读者入口。

- [x] [修改] `tests/release-ai-plugins/skill-transitions.test.ts` - 2.10 在目录生成开始前注入故障，独立检查部分写入恢复。

## 检查点与分工

- **D1 · 1.1～1.2**。独立小样本先冻结期望。根目录运行 `pnpm exec vitest run --config tests/vitest.config.ts tests/release-ai-plugins/skill-catalog.test.ts`。只对已就绪的读取器判定，完整 CLI 暂未接通的失败保持未勾。
- **D2 · 2.1～2.7**。中档可负责渲染器与导航夹具。主代理串行整合来源、预检和钩子，04 仍须保留过渡期的强制校验，05 再切换同一批测试。
- **D3 · 2.8～2.9**。一个写者重生成，低价代理可在固定输入上核对入口路径。对照目录页与真实入口，记录无 JSON 的独立生成命令、结果及旧门禁仍生效的范围。不得据此宣称已完成 05。

## 验证与停止

从根目录运行 node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check。仅在隔离夹具里用 --apply 连跑两次，核对原文件字节、链接和失败时不覆盖。用根 Vitest 配置验证目录、导航及发布抽取测试。若切换前破坏了旧门禁，把相关写入和 05 协调交付，不能绕过钩子。

达标即停。遇到失败先记录实际输入和反例，仅对有新证据的差距复测。范围内缺项先更新本组工件并严格校验。无新证据或需改变承诺时保留未完成项，不用增加重试次数换取通过。
