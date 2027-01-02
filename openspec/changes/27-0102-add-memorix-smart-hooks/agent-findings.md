# 影响后续决定的发现

## active — 访问统计只覆盖部分入口

Memorix v2.7.1 的 [普通搜索计数](https://github.com/AVIDS2/memorix/blob/v2.7.1/src/store/orama-store.ts#L2393-L2423) 采用进程内统计。[后台归档](https://github.com/AVIDS2/memorix/blob/v2.7.1/src/runtime/project-maintenance.ts#L187-L194) 未传访问映射，[保留策略](https://github.com/AVIDS2/memorix/blob/v2.7.1/src/memory/retention.ts#L426-L454) 将缺失投影为零。[独立长期记忆](https://github.com/AVIDS2/memorix/blob/v2.7.1/src/memory/long-term.ts#L849-L866) 优先使用最后访问时间，可能遮蔽较新更新。

原生函数与模拟存储对照中，普通决定创建于 181 天前、昨日更新。带昨日访问或累计三次访问时保留，缺统计时请求归档。此处只证明判断风险，未证明生产误归档。产品问题已交给原生云端化工作线复现，检索评测工作线协助。试点前重查上游与当前运行方式，用隔离样本复测，不把修复预设为已交付。

## active — 标记、召回和最终生效可能不一致

[睡眠反思](https://github.com/AVIDS2/memorix/blob/v2.7.1/src/memory/sleep-reflection.ts#L503-L550) 依据实体、标题、相似度等发现疑点。合成对照中，同标题的测试环境变化也可能触发替代信号，换标题的真实变更可能漏掉。该信号不能直接证明业务失效。接手时分开测更正、撤销、例外与下次真实回答。

## active — 现有捕获与拟议机制的边界

[现行技能](../../../ai-plugins/common-tools/skills/use-memorix/SKILL.md) 要求手动逐项确认并限制回调行为。[检索候选](../../../ai-plugins/common-tools/skills/use-memorix/references/retrieval-and-golden-set.md) 用于改善检索质量。新机制的安全执行位置、候选本机隔离、宿主中断后的处理能力尚未通过实际安装验证。试点须分开核对，禁止把评测样例当成业务事实或把现行手动限制默默删掉。
