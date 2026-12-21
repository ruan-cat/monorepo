# 01 技能文档与目录任务

## 接手与交接（Handoff）

本变更的唯一任务源是本页。按 **01 文档 → 02 依赖 → 03 提交 → 04 事故** 推进。从本批开始。先核对 Registry 校验、目录生成、原有安装入口，再交出目录命令和实际清单。

1. 恢复时先读 [交接快照](agent-progress.md) 和 [持续发现](agent-findings.md)，核对分支、HEAD、暂存与未暂存差异。对照 [提案](proposal.md)、[设计](design.md)、本目录 `specs/` 和首个未完成项，用 `openspec instructions apply --change 01-skills-documentation --json` 复核进度。
2. 主代理只统筹、定边界、验收和更新工件。执行者收到条目编号、文件白名单、依赖、验收和停止条件，只交回差异、命令结果、未决项与建议。独立审核者不得审核自己的改动，按真实入口复核失败反例和放行对照。退回原负责人修正后再审，普通进度与审查无需用户介入。
3. 每完成试点、单项验收、交接、审核返工或遇到阻塞，立即覆盖快照，写当前编号、已验结果、剩余风险、下一条命令和证据位置。同步去重发现，压缩前及恢复后复核。发现缺项时先改本页，按影响更新规格或设计，执行 `openspec validate 01-skills-documentation --strict` 后继续。仅主代理在证据通过后勾选。
4. 按当前授权推进。新增或改变 CI 门禁、真实钩子安装、外发、批量迁移、删除、提交及发布分别核对授权。仅暂停受影响的步骤。改分发技能时按根 AGENTS.md 执行两项 Creator 回归，核对 Registry 和 01 目录。验收完成时标明交接已结束和后继入口，归档另按 OpenSpec 流程处理。

## 1. 试点批次

- [x] [新增] `tests/release-ai-plugins/skill-catalog.test.ts` - 1.1 用三插件代表样本覆盖低频漏项、长描述、依赖、输入乱序、改名与移除。在隔离目录验证预期条目、链接、转义和非法来源，在内存中确认缺项对照能失败。
- [x] [新增] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/render-skill-catalog.mjs` - 1.2 提供无副作用的纯渲染与内容比对函数，拒绝不可信入口与重复 ID。跑同一组样本确认过期失败且零写入，连续生成两次字节相同。 对显式键、重复 metadata、异常缩进或续行、Tab 和其他无法识别的依赖语法明确失败，保留合法同级字段。

仅在系统临时目录验证，执行 `pnpm exec vitest run tests/release-ai-plugins/skill-catalog.test.ts`。两项联合通过再改真实目录。试点收尾清理本次临时副本。

## 2. 正式目录与导航

- [x] [新增] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs` - 2.1 实现只读检查和显式生成 CLI，复用 Registry 检查，限定写入范围。用临时仓核对陈旧清单、参数冲突和链接逃逸均非零且零写入。 非法 JSON 必须定位清单文件。
- [x] [修改] `tests/release-ai-plugins/skill-catalog.test.ts` - 2.2 增加 CLI 临时仓正反例，验证缺页、陈旧页、非法源、只读及连续生成幂等。 补充非法依赖 YAML 的真实 CLI 零写入对照，以及正常同级字段的放行对照。

- [x] [修改] `ai-plugins/skill-registry.json` - 2.3 在并行改动已稳定时运行发布技能的 `generate-skill-registry.mjs --check`。仅当清单仍滞后且没有未合并的清单编辑时，用同一脚本的 `--apply` 刷新并回读。核对来源差异，不手改描述、不回退其他任务。若已由并行维护者刷新，只核验最新结果。
- [x] [新增] `ai-plugins/docs/skills-catalog.md` - 2.4 用生成脚本的 `--apply` 从校验后的现行 Registry 生成目录。再跑 `--check`，逐 ID 对齐入口、版本、依赖、插件及条目数，检查生成说明和格式化幂等。
- [x] [新增] `ai-plugins/docs/ai-instructions.md` - 2.5 说明全局、项目、局部职责和编辑、安装、按需分发与客户端回读的区别，链接全文、正式源和操作入口，核对链接且不重复正文。
- [x] [新增] `ai-plugins/docs/skills-development.md` - 2.6 以创建、整改、局部检查和发布四个请求路由至正式规范，核对 Creator、题集、中央巡检及发布入口，明确静态与行为验收边界。
- [x] [修改] `ai-plugins/docs/use-vercel-skills-install.md` - 2.7 保留地址，分清三组公开安装、单款、更新和卸载，个人默认值链接到正式偏好。对照安装技能与平台说明核实示例，不执行安装。
- [x] [修改] `ai-plugins/docs/README.md` - 2.8 移除易过期的手写技能树，改为按意图导航。验证三平台旧入口和全文、指令说明、目录、维护与安装页均可达。
- [x] [修改] `README.md` - 2.9 在非 automd 区加入全文、指令说明、开发指南及目录直达入口，验证原插件与安装链接仍有效。
- [x] [修改] `docs/agent-maintenance.md` - 2.10 仅增加导航与 Registry 先于目录的维护顺序，核对链接及原有发布边界。
- [x] [新增] `tests/release-ai-plugins/skill-navigation.test.ts` - 2.11 从首页和旧入口验证跳转、个人偏好唯一来源、全量正式条目及失效链接反例，执行该文件并跑上面的目录回归。

## 3. 发布维护和只读检查

- [x] [修改] `tests/release-ai-plugins/changelog-same-version.test.ts` - 3.8 补充同版本发布的临时目录生成夹具，保留原有版本、日志和调用次数断言，双 PowerShell 复验。

- [x] [修改] `tests/release-ai-plugins/skill-transitions.test.ts` - 3.1 给临时仓加入目录生成器夹具和失败注入，验证预演零写入、Registry 生成与校验各一次、目录随后更新且异常中止。
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1` - 3.2 在 Registry Apply 后由目录 CLI 统一执行一次 Registry Check，再生成目录并回读，保留预演语义。跑发布临时仓测试，失败时报告已写内容和独立恢复命令。
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md` - 3.3 说明目录来源、验收与部分写入恢复，保留现有触发与三平台职责，复核命令在源码仓可执行。
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/evals/evals.json` - 3.4 追加只读检测陈旧目录及部分写入后不得重复升版的场景，保留历史题，运行 Creator 静态回归。
- [x] [修改] `tests/release-ai-plugins/complete-release.test.ts` - 3.5 注入目录缺失和过期，断言预检失败后零推送、零安装，正常对照仍按既有顺序执行。
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/complete-release.mjs` - 3.6 在完整发布入口使用先校验 Registry 再校验目录的只读 CLI，验证任何远端写入前能阻断陈旧目录。
- [x] [修改] `.github/workflows/ai-plugins-skill-registry-check.yml` - 3.7 核对门禁授权后补齐 PR 与推送的目录、导航变更触发路径。现有 Node 环境只跑目录检查，导航测试复用已安装依赖的作业。检查语法、只读性及 Windows 与 Linux 路径。

- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/release-contract.md` - 3.9 统一发布预检、只读 CI 与目录生成顺序，复核 Registry 写入和核验次数。
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/references/full-skill-release-workflow.md` - 3.10 手工核对加入目录检查，核对完整发布前置条件及失败停点。
- [x] [修改] `ai-plugins/common-tools/skills/release-ai-plugins/README.md` - 3.11 同步文档生成、独立校验与兼容入口职责。对照实际 CLI 和链接验收。

- [x] [修改] `tests/release-ai-plugins/use-other-model-package.test.ts` - 3.12 隔离测试仅在临时解包的 HEAD 中用其同版本生成器建立基线，再替换目标技能重生，对比其他技能全字段不变。保留正式仓 Registry 独立 --check 和发布路径阻断，避免把旧提交已有漂移误判为候选污染。

## 4. 联合验收

运行 `pnpm exec vitest run tests/release-ai-plugins`，核对临时仓用例实际执行量与跳过项。运行发布技能的 `generate-skill-registry.mjs --check` 与 `generate-skill-catalog.mjs --check`。从仓库根执行 `lychee --offline --no-progress --include-fragments=anchor-only README.md ai-plugins/docs docs/agent-maintenance.md`，区分旧问题与新增断链。记录检查结果和未验证平台，不触发真实发布。
