import {
	addModelUsage,
	emptyModelUsage,
	ModelBudget,
	type BudgetStop,
	type MeasuredUsage,
	type ModelUsage,
} from "./budget.js";
import {
	containsSensitiveModelData,
	MAGPIE_ORIGIN,
	type ModelDerivative,
	type ModelDispatch,
	type ModelPurpose,
} from "./model-input.js";

export interface MagpieConfig {
	apiKey?: string;
	model?: string;
	fallbackModel?: string;
	fallbackModel2?: string;
	judgeModel?: string;
}

export function readMagpieConfig(env: Readonly<Record<string, string | undefined>> = process.env): MagpieConfig {
	return {
		apiKey: env.MAGPIE_API_KEY?.trim(),
		model: safeModelId(env.SKILL_CHECK_MODEL?.trim()),
		fallbackModel: safeModelId(env.SKILL_CHECK_FALLBACK_MODEL?.trim()),
		fallbackModel2: safeModelId(env.SKILL_CHECK_FALLBACK_MODEL_2?.trim()),
		judgeModel: safeModelId(env.SKILL_CHECK_JUDGE_MODEL?.trim()),
	};
}

function safeModelId(value: unknown): string | undefined {
	return typeof value === "string" && /^[a-z0-9][a-z0-9._:/-]{0,127}$/i.test(value) && !value.includes("://")
		? value
		: undefined;
}

type JsonObject = Record<string, unknown>;

const isObject = (value: unknown): value is JsonObject =>
	value !== null && typeof value === "object" && !Array.isArray(value);

export type AssistantBlock =
	| { type: "text"; text: string }
	| { type: "tool_use"; id: string; name: string; input: JsonObject }
	| ({ type: "thinking" | "redacted_thinking" } & JsonObject);

export interface ToolResult {
	type: "tool_result";
	tool_use_id: string;
	content: string;
	is_error?: boolean;
}

export type ModelMessage =
	| { role: "user"; content: string | readonly ToolResult[] }
	| { role: "assistant"; content: readonly AssistantBlock[] };

export interface ModelTool {
	name: string;
	description: string;
	input_schema: JsonObject;
}

export interface ModelReply {
	text: string;
	blocks: readonly AssistantBlock[];
	actualModel?: string;
	stopReason?: string;
}

export interface ModelRequest<T> {
	purpose: ModelPurpose;
	derivative: ModelDerivative;
	system: string;
	messages: readonly ModelMessage[];
	tools?: readonly ModelTool[];
	requestedModel?: string;
	authorize: (dispatch: ModelDispatch) => Promise<boolean>;
	parse: (reply: ModelReply) => T | undefined;
}

export type ModelFailure =
	| BudgetStop
	| "missing-config"
	| "missing-judge"
	| "policy-denied"
	| "unsafe-input"
	| "auth-rejected"
	| "quota-unavailable"
	| "redirect-rejected"
	| "model-unavailable"
	| "request-rejected"
	| "channel-error"
	| "rate-limited"
	| "timeout"
	| "invalid-output"
	| "context-limit"
	| "output-limit";

export type ModelRun<T> =
	| { ok: true; value: T; requestedModel: string; actualModel?: string; usage: ModelUsage }
	| { ok: false; reason: ModelFailure; actualModel?: string; usage: ModelUsage };

export interface ModelRunner {
	run<T>(request: ModelRequest<T>): Promise<ModelRun<T>>;
}

export interface MagpieRunnerOptions {
	config: MagpieConfig;
	budget?: ModelBudget;
	fetch?: typeof fetch;
	sleep?: (ms: number) => Promise<void>;
}

interface Attempt {
	reply?: ModelReply;
	actualModel?: string;
	measured?: MeasuredUsage;
	reason?: ModelFailure;
	retryAfterMs?: number;
}

function measuredUsage(usage: unknown): MeasuredUsage | undefined {
	if (!isObject(usage)) return undefined;
	const input = [usage.input_tokens, usage.cache_creation_input_tokens ?? 0, usage.cache_read_input_tokens ?? 0];
	const output = usage.output_tokens;
	if ([...input, output].some((value) => typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)) {
		return undefined;
	}
	const inputTokens = (input as number[]).reduce((total, tokens) => total + tokens, 0);
	return Number.isSafeInteger(inputTokens) ? { inputTokens, outputTokens: output as number } : undefined;
}

function assistantBlock(block: unknown): block is AssistantBlock {
	if (!isObject(block)) return false;
	switch (block.type) {
		case "text":
			return typeof block.text === "string";
		case "tool_use":
			return typeof block.id === "string" && typeof block.name === "string" && isObject(block.input);
		case "thinking":
			return typeof block.thinking === "string";
		case "redacted_thinking":
			return typeof block.data === "string";
		default:
			return false;
	}
}

function readReply(body: unknown, apiKey: string): Attempt {
	if (!isObject(body)) return { reason: "invalid-output" };
	const measured = measuredUsage(body.usage);
	const model = safeModelId(body.model);
	const actualModel = model && !containsSensitiveModelData(model, apiKey) ? model : undefined;
	if (body.stop_reason === "max_tokens" || body.stop_reason === "model_context_window_exceeded") {
		return { reason: body.stop_reason === "max_tokens" ? "output-limit" : "context-limit", measured, actualModel };
	}
	const blocks = body.content;
	if (!Array.isArray(blocks) || !blocks.length || !blocks.every(assistantBlock)) {
		return { reason: "invalid-output", measured, actualModel };
	}
	const toolIds = blocks.filter((block) => block.type === "tool_use").map((block) => block.id);
	if (toolIds.length !== new Set(toolIds).size) return { reason: "invalid-output", measured, actualModel };
	return {
		measured,
		actualModel,
		reply: {
			blocks,
			text: blocks.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("\n"),
			actualModel,
			stopReason: typeof body.stop_reason === "string" ? body.stop_reason : undefined,
		},
	};
}

function retryAfterMs(value: string | null, now: number): number | undefined {
	if (value === null || !value.trim()) return undefined;
	const numeric = Number(value);
	if (Number.isFinite(numeric)) return Math.max(0, numeric * 1_000);
	const date = Date.parse(value);
	return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

async function httpFailure(response: Response, now: number): Promise<Attempt> {
	const status = response.status;
	if (status >= 300 && status < 400) return { reason: "redirect-rejected" };
	if (status === 401 || status === 403) return { reason: "auth-rejected" };
	if (status === 402) return { reason: "quota-unavailable" };
	if (status === 404) return { reason: "model-unavailable" };
	const body: unknown = await response.json().catch(() => undefined);
	const error = isObject(body) && isObject(body.error) ? body.error : undefined;
	const condition = [error?.type, error?.code, error?.message].filter((part) => typeof part === "string").join(" ");
	if (
		/insufficient[_ ](?:quota|funds)|quota[_ ](?:exceeded|exhausted)|billing[_ ](?:error|hard[_ ]limit|not[_ ]active)/i.test(
			condition,
		)
	) {
		return { reason: "quota-unavailable" };
	}
	if (
		/model[_ ](?:not[_ ]found|unavailable|not[_ ]supported)|(?:no|unknown|unsupported) model|no available (?:channel|provider)/i.test(
			condition,
		)
	) {
		return { reason: "model-unavailable" };
	}
	const retryAfter = retryAfterMs(response.headers.get("retry-after"), now);
	if (status === 429) return { reason: "rate-limited", retryAfterMs: retryAfter };
	if (status === 408 || status >= 500) return { reason: "channel-error", retryAfterMs: retryAfter };
	return { reason: "request-rejected" };
}

export function createMagpieRunner({
	config,
	budget = new ModelBudget(),
	fetch: send = globalThis.fetch,
	sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: MagpieRunnerOptions): ModelRunner {
	const apiKey = config.apiKey?.trim();
	const primary = safeModelId(config.model);
	const judge = safeModelId(config.judgeModel);
	const defaults = [
		...new Set([primary, safeModelId(config.fallbackModel), safeModelId(config.fallbackModel2)]),
	].filter((model): model is string => !!model);
	let channelCooldown = Promise.resolve();
	const waitForChannelCooldown = async () => {
		while (budget.canDispatch()) {
			const current = channelCooldown;
			await current;
			if (channelCooldown === current) return;
		}
	};
	const shareChannelCooldown = (ms: number) => {
		const waiting = sleep(ms);
		const previous = channelCooldown;
		channelCooldown = Promise.all([previous, waiting]).then(
			() => undefined,
			() => undefined,
		);
		return waiting;
	};

	return {
		async run<T>(request: ModelRequest<T>): Promise<ModelRun<T>> {
			const usage = emptyModelUsage();
			let actualModel: string | undefined;
			const fail = (reason: ModelFailure): ModelRun<T> => ({ ok: false, reason, usage, actualModel });
			if (!apiKey || !primary) return fail("missing-config");
			if (request.purpose === "judge" && !judge) return fail("missing-judge");
			const models =
				request.purpose === "judge" && judge
					? [judge]
					: request.requestedModel
						? defaults.filter((model) => model === request.requestedModel)
						: defaults;
			let lastFailure: ModelFailure = "model-unavailable";
			for (const model of models) {
				const payload = {
					model,
					max_tokens: budget.options.maxOutputTokens,
					system: request.system,
					messages: request.messages,
					tools: request.tools,
				};
				if (containsSensitiveModelData(payload, apiKey)) return fail("unsafe-input");
				let corrected = false;
				for (let retry = 0; retry <= 2; retry++) {
					const system = corrected
						? `${payload.system}\nThe previous response was unusable. Follow the specified output format exactly.`
						: payload.system;
					const body = JSON.stringify({ ...payload, system });
					const inputEstimate = Buffer.byteLength(body, "utf8");
					await waitForChannelCooldown();
					const lease = await budget.reserve(inputEstimate);
					if (typeof lease === "string") return fail(lease);
					const controller = new AbortController();
					let dispatched = false;
					let timer: ReturnType<typeof setTimeout> | undefined;
					const timeout = new Promise<Attempt>((resolve) => {
						timer = setTimeout(
							() => {
								controller.abort();
								resolve({ reason: dispatched ? "timeout" : "time-limit" });
							},
							Math.min(budget.options.requestTimeoutMs, budget.remainingMs, 2_147_483_647),
						);
					});
					const attempt = await Promise.race([
						timeout,
						(async (): Promise<Attempt> => {
							for (;;) {
								if (controller.signal.aborted || budget.remainingMs === 0) return { reason: "time-limit" };
								if (!budget.canDispatch()) return { reason: "channel-paused" };
								await waitForChannelCooldown();
								if (controller.signal.aborted || budget.remainingMs === 0) return { reason: "time-limit" };
								if (!budget.canDispatch()) return { reason: "channel-paused" };
								const cooling = channelCooldown;
								let allowed: boolean;
								try {
									allowed = await request.authorize({
										channel: MAGPIE_ORIGIN,
										model,
										purpose: request.purpose,
										derivative: request.derivative,
									});
								} catch {
									return { reason: "policy-denied" };
								}
								if (controller.signal.aborted || budget.remainingMs === 0) return { reason: "time-limit" };
								if (!budget.canDispatch()) return { reason: "channel-paused" };
								if (channelCooldown !== cooling) continue;
								if (!allowed) return { reason: "policy-denied" };
								dispatched = true;
								break;
							}
							try {
								const response = await send(`${MAGPIE_ORIGIN}/v1/messages`, {
									method: "POST",
									redirect: "manual",
									signal: controller.signal,
									headers: {
										"content-type": "application/json",
										"x-api-key": apiKey,
										"anthropic-version": "2023-06-01",
									},
									body,
								});
								if (response.redirected) return { reason: "redirect-rejected" };
								if (!response.ok) return await httpFailure(response, budget.now());
								return readReply(await response.json().catch(() => undefined), apiKey);
							} catch {
								return { reason: controller.signal.aborted ? "timeout" : "channel-error" };
							}
						})(),
					]);
					clearTimeout(timer);
					addModelUsage(usage, lease.finish(dispatched, attempt.measured));
					actualModel = attempt.actualModel;
					const value = attempt.reply ? request.parse(attempt.reply) : undefined;
					if (attempt.reply && value !== undefined) {
						budget.recordChannelAttempt("success");
						return { ok: true, value, requestedModel: model, actualModel: attempt.reply.actualModel, usage };
					}
					lastFailure = attempt.reason ?? "invalid-output";
					if (["auth-rejected", "quota-unavailable", "redirect-rejected"].includes(lastFailure)) {
						budget.recordChannelAttempt("pause");
						return fail(lastFailure);
					}
					if (lastFailure === "model-unavailable") break;
					if (lastFailure === "invalid-output") {
						budget.recordChannelAttempt("failure");
						if (corrected || retry === 2) return fail(lastFailure);
						corrected = true;
						continue;
					}
					if (lastFailure !== "channel-error" && lastFailure !== "rate-limited" && lastFailure !== "timeout") {
						if (dispatched) budget.recordChannelAttempt("success");
						return fail(lastFailure);
					}
					budget.recordChannelAttempt("failure");
					if (lastFailure === "rate-limited") {
						const wait = Math.max(500 * 2 ** retry, attempt.retryAfterMs ?? 0);
						if (!budget.canDispatch()) return fail(budget.remainingMs > 0 ? "channel-paused" : "time-limit");
						if (wait >= budget.remainingMs) {
							budget.recordChannelAttempt("pause");
							return fail("time-limit");
						}
						await shareChannelCooldown(wait);
						if (retry === 2) break;
						continue;
					}
					if (retry === 2) break;
					const wait = Math.max(500 * 2 ** retry, attempt.retryAfterMs ?? 0);
					if (!budget.canDispatch()) return fail(budget.remainingMs > 0 ? "channel-paused" : "time-limit");
					if (wait >= budget.remainingMs) return fail("time-limit");
					await sleep(wait);
				}
			}
			return fail(lastFailure);
		},
	};
}
