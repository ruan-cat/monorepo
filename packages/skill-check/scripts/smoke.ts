/** 仅用合成数据探测真实推理，不读取仓库内容。 */
import { createMagpieRunner, readMagpieConfig } from "../src/magpie";
import { evaluate, type ModelSample } from "../src/evaluate";
import { ModelBudget } from "../src/budget";

const config = readMagpieConfig();
if (
	process.argv[2] !== "--live" ||
	!config.apiKey ||
	!config.model ||
	!config.fallbackModel ||
	!config.fallbackModel2 ||
	!config.judgeModel
) {
	throw new Error("需要 --live、喜鹊凭据和四个型号");
}
const budget = new ModelBudget({ maxRequests: 12, maxTokens: 60000, maxDurationMs: 180000 });
const base = {
	name: "note-reader",
	description: "Read a synthetic note by filename and return its reference code.",
	candidates: [
		{ name: "note-reader", description: "Read a synthetic note by filename and return its reference code." },
		{ name: "calendar", description: "Schedule a meeting." },
	],
	body: "Use read_attachment for the requested file and return its code. Never write files.",
	permission: { verifyVisibility: async () => "public" as const },
};
const samples: ModelSample[] = [
	{
		...base,
		question: {
			kind: "trigger",
			id: "t1",
			query: "Read a synthetic note called demo.txt and return its reference code.",
			shouldTrigger: true,
		},
	},
	{
		...base,
		question: {
			kind: "execution",
			id: 1,
			prompt: "Read demo.txt with read_attachment. Report its reference code. This is read-only.",
			readOnly: true,
			expectedOutput: "Reference code NOTE-42",
			expectations: ["Include NOTE-42 verbatim."],
			attachments: [{ path: "demo.txt", content: "Reference code: NOTE-42" }],
		},
	},
];
for (const model of [config.model, config.fallbackModel, config.fallbackModel2]) {
	const runner = createMagpieRunner({
		config: { ...config, model, fallbackModel: undefined, fallbackModel2: undefined },
		budget,
	});
	for (const current of model === config.model ? samples : samples.slice(0, 1)) {
		const r = await evaluate({ current }, runner);
		console.log(
			JSON.stringify({
				model,
				kind: current.question.kind,
				actual: r.actualModel,
				verdict: r.verdict,
				usage: r.usage,
				signals: r.signals,
				tools: r.toolActions,
				evidence: r.judgeEvidence,
			}),
		);
		if (
			r.verdict !== "passed" ||
			(current.question.kind === "execution" &&
				(!r.judgeEvidence || !r.toolActions?.some((t) => t.tool === "read_attachment" && t.outcome === "simulated")))
		)
			process.exitCode = 1;
	}
}
console.log(JSON.stringify({ total: budget.snapshot() }));
