// Only a fixed hint may enter the developer context. Never copy user input into it.
import { readFileSync } from "node:fs";

// Leave explicit routing, single-person work and resource audits to the existing rules.
const reserved =
	/EXECUTION_ONLY|DECISION_BUDGET|子代理|工作树|遗留资源|核实通知|worktree|\b(?:subagents?|workers?)\b/iu;
const solo =
	/(?:只|仅)(?:由|限|准|能)?(?:你|当前|一|1|派)|你自己|自己做|独自|都别建|do not delegate|only one|by yourself/iu;
const denied =
	/(?:不许|不用|不准|不想|不要|不能|不需要|别|禁止|不得|无需|不).{0,8}(?:派|分配|委托|转交|转派|分工|调度|并行|开新|创建|启动|人手|资源|线程|代理|agent)/iu;
const nonTask =
	/翻译|润色|改写|逐字|复述|原样|给定命令|只问|先别做|先别执行|(?:只|仅)(?:执行|运行|解释|说明|讨论|总结|给思路|看方案|要方案)|分析这段话|\x60{3}|<\/?(?:INSTRUCTIONS|system|developer|user)\b/iu;
const dependent =
	/上一步的结果|根据.{0,12}结果再|再根据|等.{1,10}完成后|查完.{0,10}再|取决于|based on (?:its|the) result/iu;
const check =
	/对[一下对齐得账表比上]|核[实验算对查]|[检排]查|查[看漏错下清一]|看[一下看]|复[测算核查]|找[出到不]|验证|测[试一]|汇总|列[出一差]|有没有|能不能|对不对|缺没缺|得上|多少|齐了没|是否|比[对较]|漏[配单掉]|差[额异几]|重复|冲突|[算查]一下|\b(?:audit|check|compare|verify|validate|test)\b/iu;
const boundary =
	/[。！？?!；;\n]+|(?=另外|顺便|还有|以及|同时|再(?:给我|帮我)?(?:查|看|核)|也(?:给我|帮我)?(?:过|对|查|看)|\band also\b)/iu;

// In spoken requests a single verb can govern several exception lists.
const anomaly =
	/超[标额支限]|[少多错漏重][算计收付发记报扣退配交开装填]|[缺漏][单项货失配]|漏掉|不(?:一致|符|对|齐)|对不上|重复|冲突|异常|差[额异错]|过期|超时|失败|没[到发收对]|不足|超出/u;
const collect = /捋|理[一出]|挑|找|筛|揪|列|整理|汇总|统计|算[一出下]|查|看|核|对[一账比]|给我|告诉我/u;

function sharedChecks(text) {
	if (!collect.test(text) || /(?:这|那|同一|单)[一]?[条笔张个](?:记录|订单)|(?:订单|单号)\s*[A-Z]*\d+\b/iu.test(text))
		return false;
	const parts = text.split(/(?:[、，,；;。！？?!\n]|以及|还有|和|跟|与|顺便)+/u);
	return parts.filter((p) => p.trim().length >= 3 && anomaly.test(p)).length >= 2;
}

function needsReview(event) {
	if (
		event.hook_event_name !== "UserPromptSubmit" ||
		event.agent_id ||
		event.agent_type ||
		typeof event.prompt !== "string"
	)
		return false;
	const text = event.prompt.trim();
	if (!text || text.length > 6000 || /^(?:\/|!|<|# |[{\[]|~~~)/u.test(text)) return false;
	if ([reserved, solo, denied, nonTask, dependent].some((rule) => rule.test(text))) return false;
	// This is a candidate signal only. The parent checks independence, scope, cost and available tools.
	return (
		sharedChecks(text) || text.split(boundary).filter((part) => part.trim().length >= 5 && check.test(part)).length >= 2
	);
}

try {
	const event = JSON.parse(readFileSync(0, "utf8"));
	if (needsReview(event)) {
		const additionalContext =
			"先读 use-other-model/SKILL.md 至宿主原生并行。两项可分开核验且各需多步，查低价型号，连续调用两次 spawn_agent 再查材料。等待前亲自逐项复算明细及合计。收齐两份回执后必须再运行一次命令，把两份实际回报的编号、数值和合计与原始数据逐项比对，输出漏项、错值并纠正，答复说明差异。用户限制优先，单项、依赖、禁派不派，不外发。";
		process.stdout.write(
			JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext } }),
		);
	}
} catch {
	// An invalid event must not prevent submission.
}
