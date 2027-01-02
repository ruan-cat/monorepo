# 实施清单

[交接入口](handoff.md) · [行为规格](specs/memorix-smart-hooks/spec.md) · [设计](design.md)

这里只列实施项。当前为规划阶段，待明确开始实施后再执行。路径相对仓库根。先走隔离试点，未验证的宿主或恢复能力不得写成已支持。

## 1. 试点验证

- [ ] [新增] `tests/use-memorix/smart-hooks.test.ts` - 1.1 使用隔离的合成项目和可观测的存储替身，先固定未启用零注册、手动一次、双入口重复、跨日改口、同名异域、低频有效与高频错误对照，记录尚未满足的行为。
- [ ] [新增] `ai-plugins/common-tools/skills/use-memorix/references/smart-hooks.md` - 1.2 用首个实际可验证的宿主走通最小事件与独立复核试验，写清配置位置、启停、权限来源、候选隔离、恢复方式及能力缺口。缺少安全接入时停在试验，不假设回调能直接发起模型。
- [ ] [新增] `ai-plugins/common-tools/skills/use-memorix/scripts/smart-hooks.mjs` - 1.3 复用现有能力完成必要的确定性接入与隔离检查。预检绑定、去重、限制递归，未启用即退出。若原生入口足够，先修正本项并给出无需脚本的试验证据。

## 2. 已启用项目的自动维护

前置条件为试点证明本机候选不会进入正式召回和云端，也能在安全边界内组织复核。确定平台和资源路径后先在此补全逐文件任务，再编辑相应模板或脚本。

- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/references/setup-and-hooks.md` - 2.1 说明全局与局部安装和项目启用的区别，保留旧字段、降噪与自定义入口，验证重复配置、停用恢复和不支持的宿主。
- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/references/smart-hooks.md` - 2.2 根据试点写出阶段判断、筛选晋升、历史订正、独立复核和静默反馈方法。中断后在原设备重开同一已启用项目时静默补审，已完成的跳过，缺证的留本机等相关任务。
- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/references/memory-care.md` - 2.3 在明确启用的范围内衔接自动处置与原手动路径，重读身份和修订，覆盖跨会话订正、合并、撤销及后续正常检索。保留仍有效条件和无权改动的记录。
- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/references/retention-and-archive.md` - 2.4 对照原归档条件处理有据替代和误判，区分缺失访问统计、零次访问与实际采用，检验低频记录仍可用。明确逻辑退出与物理清除边界。
- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/SKILL.md` - 2.5 保留手动路径及旧触发语义，给可选机制清晰独立入口。根据验证结果对齐自动决策与现行确认要求，明确禁止捕获回调越权，不依赖指定个人身份或其他记忆系统。

- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/references/retrieval-and-golden-set.md` - 2.6 对齐主动提示与自动复测的判据、授权和人工审核入口，区分待验、已恢复、错配、排序和可复现漏检。保留独立长期记忆及原有捕获边界。
- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/scripts/smart-hooks.mjs` - 2.7 在试点通过的执行位置衔接业务先交付、后台复核、同修订回读、向量新鲜度和同题复跑。复用现有检索和脱敏校验能力，重判真实回执、去重生成草案，仅在变化或异常时补报一次。实际写入边界按第十四题确认结果调整。
- [ ] [修改] `tests/use-memorix/smart-hooks.test.ts` - 2.8 用可暂停的复核替身证明交付先于复核完成，正常静默、异常与变更合报。覆盖旧向量、错项目、fast 命中、真实零候选、纯模糊、空回执、复测恢复、重复请求及长期记忆分流。验证未授权时不改正式集。

## 3. 回归与交付判据

- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/evals/triggers.json` - 3.1 验证显式启用、仅存一次、仅安装、普通 Git 目录和检索评测请求能正确分流。
- [ ] [修改] `ai-plugins/common-tools/skills/use-memorix/evals/evals.json` - 3.2 用真实口语与反例核对 AI 的纠正、保护和复核决策，包含证据不足、无新增知识、历史误导及缺少复核者。禁止用写入数量评分。
- [ ] [修改] `tests/use-memorix/smart-hooks.test.ts` - 3.3 验证试点入口、离线重启、并发覆盖、独立复核和简报。混合可核实、缺证和已处理记录，模拟强制关闭、原设备另开新会话、再次打开、换机与停用，核对补审、去重与候选隔离。复测手动维护、检索捕获与改口后的真实召回。缺失运行证据不得标为完成。

按仓库现行门禁运行相关测试及技能源码校验。实际试点还需回放同一脱敏查询，核对修复前后命中证据、业务交付与复核完成的先后、额外简报条数。未启用项目出现任何自动写入、未审内容被同步、统计误伤仍有效知识、复核失败却宣称成功，均停止推进并记录最小反例。产品计数修复由上游负责，不在此复制开发任务。
