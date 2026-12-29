import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";

const root = fileURLToPath(new URL("../../ai-plugins/common-tools/", import.meta.url));
const read = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const manifest = read(".codex-plugin/plugin.json");
const config = read(manifest.hooks);
const handler = config.hooks.UserPromptSubmit[0].hooks[0];

function run(prompt, extras = {}) {
	const input = prompt === undefined ? "{" : JSON.stringify({ hook_event_name: "UserPromptSubmit", prompt, ...extras });
	const result = spawnSync(process.execPath, ["-e", handler.command.slice('node -e "'.length, -1)], {
		cwd: tmpdir(),
		env: { ...process.env, PLUGIN_ROOT: root },
		encoding: "utf8",
		input,
		timeout: 3000,
		windowsHide: true,
	});
	assert.equal(result.status, 0, result.stderr);
	assert.equal(result.stderr, "");
	return result.stdout;
}

test("Codex 指向自己的唯一消息钩子，使用插件根目录并设置短超时", () => {
	assert.equal(manifest.hooks, "./.codex-plugin/hooks.json");
	assert.deepEqual(config, {
		hooks: {
			UserPromptSubmit: [
				{
					hooks: [
						{
							type: "command",
							command:
								"node -e \"import(require('node:url').pathToFileURL(require('node:path').join(process.env.PLUGIN_ROOT,'skills/use-other-model/scripts/codex-dispatch.mjs')))\"",
							timeout: 3,
						},
					],
				},
			],
		},
	});
});

const tasks = [
	"仓库今天能不能结账、能不能发货？请给我两份核验结果再一起做判断。库存看 bins.csv 和 count.csv，按期初加收货减拣货减破损，核对每个 SKU 和总数，列差异。发货看 orders.csv 和 labels.csv，按 ready 订单应有包裹数检查漏单、多单、重复面单、作废单发货和无订单的面单。两边都急，汇总前分别复算，告诉我先处理哪些编号。只读，别联网、写文件或安装，控制成本，350 字以内。",
	"那你帮我看下这次活动到底谁没到，有没有人重复签、没报名也来了。还有设备都收齐了没，多还少还的、压根没借就退的都跟我说一下。我不想挨个翻这几个表，你直接把有问题的编号和差多少告诉我就行了。只看本地，只读，省着点用。",
	"那你给我看看这批页面能上了吗，别光看首页啊。live 页面点出去有没有到草稿或者根本打不开的地方？封面也顺便过一遍，漏配的、找不到素材的、还没准备好的都列出来。草稿自己的问题就先别管了。告诉我得先改哪几个，只查本地，不动文件。 成本给我控制一下。",
	"那你就帮我过一下吧，现在这套东西能发吗？包跟市场上登记的要对得上，缺没缺、有没有多的，版本对不对。文档也给我看看，能看到的入口，指过去的文件要是没打进包，发了人家也打不开。把需要改的告诉我，先别动文件，别联网，省着点用。",
	"你看明天出行这块我还要处理啥啊，哪些车坐不下，差几个位置？住宿也给我对对，有票的漏没漏安排房，谁被安排两遍了，没票给了房的也说一下。一个人有两张票就都占座，安排住宿只算一个人。查本地就行，别改，省着点。",
	"帮我核对这批对账单有没有重复收费？另外检查一下退回来的物料是否全都能对上原批次。",
	"这批订单收款不对的、发货数量对不上的都帮我捋一下呗，单号和差多少列出来，取消的别算，不改文件。",
	"这次发版版本不符的和部署摘要对不上的给我挑出来，哪个包哪个环境，应该是什么实际是什么都说清楚，文件别动。",
	"你过一下这堆表呗，报销超标的、考勤少算的都给我捋出来，哪个人差多少，最后各自合计一下就行了。只看当前目录里的资料，不改东西。",
	"这批订单少收的钱、漏发的货都给我捋出来。",
	"发票重复的跟回款少记的，给我筛出来。",
];

test("日常问法触发固定上下文，不提升用户文字为开发者指令", () => {
	const reference = run(tasks[0]);
	const parsed = JSON.parse(reference);
	const hint = parsed.hookSpecificOutput.additionalContext;
	assert.deepEqual(parsed, { hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: hint } });
	assert.match(hint, /use-other-model.*两次 spawn_agent.*复算.*回执.*限制/);
	assert.ok(hint.length < 200);
	assert.match(hint, /收齐两份回执后.*命令.*实际回报.*原始数据.*漏项.*错值/);
	for (const prompt of tasks.slice(1)) assert.equal(run(prompt), reference);
	assert.equal(run(tasks[1] + " 请把编号 CANARY-7788 也记上。"), reference);
});

test("单项、受限执行、资源盘点和依赖工作不追加上下文", () => {
	for (const prompt of [
		"继续",
		"订单 O037 的金额、状态都告诉我。",
		"帮我看这笔订单少收的钱、漏发的货。",
		"翻译：报销超标的、考勤少算的都给我捋出来。",
		"报销超标的、考勤少算的都捋出来，禁止分工。",
		"先找出超标的报销，再根据结果看少算的考勤。",
		"只查一下遗留工作树和分支，不要新建。",
		"帮我按原样执行 git status",
		"你好，能不能告诉我现在几点了？",
		"你看一下 products.csv，BB81 这个叫什么来着，库存还有多少？直接告诉我就行。",
		"这五棵旧工作树你给我盘一盘，只看 trees.csv，说下都是什么状态、还缺什么才能判断。就盘点一下，什么都别建，也别通知人。",
		"你自己对一下报名和签到，再把借还差额列一下，别派给别人。只读，不联网，简单点。",
		"课表对一下教师重叠和教室缺座。只安排一名低成本子代理帮忙，不能再转派，你自己也要核实。只读，不改文件。",
		"只读盘点旧工作树。核对分支是否交付，顺便检查是否有草稿。",
		"翻译以下两句话。" + tasks[1],
		"只准一名复核者。" + tasks[1],
		"不要分工。" + tasks[1],
		"先核对哪些客户编号冲突。再根据结果检查受影响的订单。",
		"ROLE: EXECUTION_ONLY " + tasks[1],
		"DECISION_BUDGET: 0 " + tasks[1],
		"/review " + tasks[1],
		tasks[1].repeat(Math.ceil(6001 / tasks[1].length)),
		null,
		undefined,
	])
		assert.equal(run(prompt), "");
	assert.equal(run(tasks[1], { agent_id: "worker" }), "");
	assert.equal(run(tasks[1], { agent_type: "worker" }), "");
	assert.equal(run(tasks[1], { hook_event_name: "SessionStart" }), "");
});
