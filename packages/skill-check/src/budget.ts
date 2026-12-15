export interface ModelUsage {
	requests: number;
	inputTokens: number;
	outputTokens: number;
	unknown: boolean;
}

export type MeasuredUsage = Omit<ModelUsage, "requests" | "unknown">;

export function emptyModelUsage(): ModelUsage {
	return { requests: 0, inputTokens: 0, outputTokens: 0, unknown: false };
}

export function addModelUsage(total: ModelUsage, used: ModelUsage): void {
	total.requests += used.requests;
	total.inputTokens += used.inputTokens;
	total.outputTokens += used.outputTokens;
	total.unknown ||= used.unknown;
}

export interface ModelBudgetOptions {
	maxRequests?: number;
	maxTokens?: number;
	maxConcurrency?: number;
	requestTimeoutMs?: number;
	maxDurationMs?: number;
	maxOutputTokens?: number;
	now?: () => number;
}

export type BudgetStop = "request-limit" | "token-limit" | "time-limit" | "channel-paused";

interface BudgetLease {
	finish: (dispatched: boolean, measured?: MeasuredUsage) => ModelUsage;
}

const DEFAULTS = {
	maxRequests: 300,
	maxTokens: 2_000_000,
	maxConcurrency: 2,
	requestTimeoutMs: 90_000,
	maxDurationMs: 45 * 60_000,
	maxOutputTokens: 2_048,
};

export class ModelBudget {
	readonly options: Readonly<typeof DEFAULTS>;
	readonly now: () => number;
	private readonly deadline: number;
	private readonly usage = emptyModelUsage();
	private readonly waiters = new Set<() => void>();
	private active = 0;
	private reservedTokens = 0;
	private channelFailures = 0;
	private channelPaused = false;

	constructor({ now = Date.now, ...overrides }: ModelBudgetOptions = {}) {
		const options = { ...DEFAULTS, ...overrides };
		if (Object.values(options).some((value) => !Number.isSafeInteger(value) || value <= 0)) {
			throw new RangeError("Model budget limits must be positive safe integers.");
		}
		this.options = Object.freeze(options);
		this.now = now;
		this.deadline = now() + options.maxDurationMs;
	}

	get remainingMs(): number {
		return Math.max(0, this.deadline - this.now());
	}

	snapshot(): ModelUsage {
		return { ...this.usage };
	}

	recordChannelAttempt(result: "success" | "failure" | "pause"): void {
		this.channelFailures = result === "success" ? 0 : this.channelFailures + 1;
		if (result === "pause" || this.channelFailures >= 5) {
			this.channelPaused = true;
			this.wake();
		}
	}

	async reserve(inputTokens: number): Promise<BudgetLease | BudgetStop> {
		if (!Number.isSafeInteger(inputTokens) || inputTokens < 0) throw new RangeError("Invalid model input estimate.");
		const outputTokens = this.options.maxOutputTokens;
		const reserved = inputTokens + outputTokens;
		for (;;) {
			if (this.channelPaused) return "channel-paused";
			if (this.remainingMs === 0) return "time-limit";
			if (this.usage.requests >= this.options.maxRequests) return "request-limit";
			const used = this.usage.inputTokens + this.usage.outputTokens;
			if (used + reserved > this.options.maxTokens) return "token-limit";
			if (
				this.active < this.options.maxConcurrency &&
				this.usage.requests + this.active < this.options.maxRequests &&
				used + this.reservedTokens + reserved <= this.options.maxTokens
			) {
				this.active++;
				this.reservedTokens += reserved;
				break;
			}
			await this.waitForLease();
		}

		let finished = false;
		return {
			finish: (dispatched, measured) => {
				if (finished) return emptyModelUsage();
				finished = true;
				const usage = dispatched
					? {
							requests: 1,
							inputTokens: measured?.inputTokens ?? inputTokens,
							outputTokens: measured?.outputTokens ?? outputTokens,
							unknown: !measured,
						}
					: emptyModelUsage();
				this.active--;
				this.reservedTokens -= reserved;
				addModelUsage(this.usage, usage);
				this.wake();
				return usage;
			},
		};
	}

	canDispatch(): boolean {
		return !this.channelPaused && this.remainingMs > 0;
	}

	private wake(): void {
		for (const waiter of this.waiters) waiter();
	}

	private waitForLease(): Promise<void> {
		return new Promise((resolve) => {
			const complete = () => {
				clearTimeout(timer);
				this.waiters.delete(complete);
				resolve();
			};
			const timer = setTimeout(complete, Math.min(this.remainingMs, 2_147_483_647));
			this.waiters.add(complete);
		});
	}
}
