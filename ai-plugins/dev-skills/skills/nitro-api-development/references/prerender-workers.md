# ④ 让多个 CPU 核心承担剩余的 SSR

先用 [分阶段诊断](prerender-performance.md) 排除资源请求、重复遍历和写盘瓶颈。`concurrency` 是同时处理的路由上限，工作线程数是独立 JS 渲染器的数量。提高前者可以重叠等待，不能自动将同步 Vue 渲染分到多个核心。

## 先查原生支持

1. 核实构建脚本、锁文件、实际解析到的 Nitro 包及其配置类型和调度实现。查 [上游 workers 提案](https://github.com/nitrojs/nitro/pull/5202) 和目标版本发布记录。不能凭 PR 状态或主版本号假定当前安装包提供 `prerender.workers`。
2. 若原生实现可用，优先在同一路由集对照原生单线程和多线程，移除自定义池，检查请求失败是否能传出。用实际分配计数确认有多个线程参与。并发为 1 时，即使有多个线程也可能始终只有一个请求在跑。
3. 本文的替代方案只解释一个已验证过的 **Nuxt + nitropack 2.14.0** 适配。Vite 插件、Nitro v3 服务端入口、线上 Cloudflare Worker 和构建期 Node 线程分属不同环境。其他版本先重新核实 [临时入口加载顺序](https://github.com/nitrojs/nitro-v2/blob/v2.14.0/src/core/prerender/prerender.ts#L65-L99)，契约不一致停在原生路径。不要叠加两套线程池。

## 接管临时入口，保留主线程爬链

以下分段代码用于审查适配点。`docs-prerender.ts` 作为 Nuxt 构建模块注册，原服务改名为 `renderer.mjs`。`pool.mjs` 只复制到本次临时目录，占据 Nitro 即将导入的 `index.mjs`，暴露相同的两个函数。这里的两个环境变量由应用自定义。默认关闭，线程数为 1 时绕过调度包装。下面仅展示线程分支，路由登记和完整性检查独立保留。

```ts
import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import { defineNuxtModule } from "nuxt/kit";

export default defineNuxtModule({
	setup(_, nuxt) {
		if (nuxt.options.dev || process.env.DOCS_FAST_PRERENDER !== "1") return;
		nuxt.hook("nitro:init", (nitro) => {
			const count = Number(process.env.DOCS_PRERENDER_WORKERS ?? 1);
			const limit = nitro.options.prerender.concurrency ?? 1;
			if (!Number.isInteger(count) || count < 1 || count > limit) throw new Error("检查线程和并发上限");
			if (count === 1) return;
			nitro.hooks.hook("prerender:init", (renderer) => {
				renderer.hooks.hook("rollup:before", (_, config) => {
					const output = config.output;
					if (!output || Array.isArray(output) || output.entryFileNames !== "index.mjs") {
						throw new Error("临时入口契约变化");
					}
					config.output = { ...output, entryFileNames: "renderer.mjs" };
				});
				renderer.hooks.hook("compiled", () =>
					copyFile(new URL("./pool.mjs", import.meta.url), join(renderer.options.output.serverDir, "index.mjs")),
				);
			});
		});
	},
});
```

示例假设两个源文件同目录，且项目编译模块后仍能通过该 URL 找到文件。检查生成目录、真实入口导出、临时文件生命周期和最终部署包。禁止修改依赖安装目录或覆盖生产入口。

## 调度与响应传输

以下是 `pool.mjs` 的关键逻辑，分为父线程和工作线程两侧。`pool` 中每个代理需实现 `request`、`pending` 和 `close`。示例用 `/guide` 代替站点自己的分区清单。仅对无副作用的只读入口做广播。

```js
function createDispatcher(pool, roots) {
	const owners = new Map();
	return async function localFetch(url, options) {
		let result;
		if (roots.has(url)) {
			[result] = await Promise.all(pool.map((worker) => worker.request(url, options)));
		} else {
			const key = url.replace(/\/_payload\.json$/, "").toLowerCase();
			const owner = owners.get(key) ?? pool.reduce((a, b) => (a.pending.size <= b.pending.size ? a : b));
			owners.set(key, owner);
			result = await owner.request(url, options);
		}
		return { ...result, headers: new Headers(result.headers), arrayBuffer: async () => result.body };
	};
}
```

- 分区首页到达时广播，在各线程生成侧栏样板，只将一份响应交给 Nitro。它不阻塞其他页面的首次渲染，冷线程须保留原组件。无样板需求时传空集合。
- 新页面优先找在途请求最少的线程。同一个 HTML 和后续 payload 尽量共享线程内状态。去后缀、转小写仅为调度，实际 URL、缓存键、文件名及路由去重不能照搬。多语言、带查询串、其他 payload 格式须重新定义归属，收益不明时先测单纯的最少在途。
- 线程越多，重复加载服务、导航、堆内存与广播的成本越高。不能根据逻辑核数直接决定线程数。

下面展示消息传输和关闭的最小骨架。`new Worker` 指向本文件，依靠 `workerData` 区分角色。父线程按编号关联请求，子线程每次只转移独立的响应缓冲区。只支持已核对的 URL、可结构化克隆的选项、响应头和二进制正文契约。

```js
import { Worker, parentPort, workerData } from "node:worker_threads";

let failure;
function startRenderer() {
	const worker = new Worker(new URL(import.meta.url), { workerData: { render: true } });
	const pending = new Map();
	let seq = 0;
	let terminating = false;
	function fail(error) {
		failure ??= error;
		for (const request of pending.values()) request.reject(error);
		pending.clear();
	}
	worker.on("error", fail);
	worker.on("exit", (code) => {
		if (!terminating) fail(new Error("Unexpected renderer exit " + code));
	});
	worker.on("message", (msg) => {
		if (msg.error) return fail(new Error(msg.error));
		pending.get(msg.id)?.resolve(msg);
		pending.delete(msg.id);
	});
	function request(url, options) {
		if (failure) return Promise.reject(failure);
		const id = ++seq;
		return new Promise((resolve, reject) => {
			pending.set(id, { resolve, reject });
			try {
				worker.postMessage({ id, url, options });
			} catch (error) {
				fail(error);
			}
		});
	}
	return {
		pending,
		request,
		async close() {
			try {
				if (!failure) await request();
			} finally {
				terminating = true;
				await worker.terminate();
			}
		},
	};
}

const pool = [];
if (workerData?.render) {
	const renderer = await import("./renderer.mjs");
	parentPort.on("message", async ({ id, url, options }) => {
		try {
			if (url === undefined) {
				await renderer.closePrerenderer();
				parentPort.postMessage({ id });
				return;
			}
			const response = await renderer.localFetch(url, options);
			const body = await response.arrayBuffer();
			const { status, statusText, headers } = response;
			parentPort.postMessage({ id, status, statusText, headers: [...headers], body }, [body]);
		} catch (error) {
			parentPort.postMessage({ id, error: String(error?.stack ?? error) });
		}
	});
} else {
	const count = Number(process.env.DOCS_PRERENDER_WORKERS);
	for (let i = 0; i < count; i++) pool.push(startRenderer());
}

export const localFetch = createDispatcher(pool, new Set(["/guide"]));
export async function closePrerenderer() {
	const closed = await Promise.allSettled(pool.map((worker) => worker.close()));
	const error = failure ?? closed.find((item) => item.status === "rejected")?.reason;
	if (error) throw error;
}
```

把两个 JS 片段放入同一模块，确认 `renderer.mjs` 确实由构建产生。真实接入时按构建机预算设置超时、取消和异常退出清理，特别测试启动失败、永久不响应、不可克隆请求与关闭异常。此骨架没有超时机制。响应体会先完整读入内存，流式请求、重复响应头、复杂请求对象或接口不同的版本需独立适配。

## 失败与回退

HTTP 404 有响应，按路由规则统计。传输异常可能在取得 Response 前发生。若外层队列收集单项异常继续执行，关闭时要等全部线程结束并重新报告首个错误。用一个请求成功、另一个拒绝的样例验证错误可见且没有残留线程，同时按 [产物验收](prerender-validation.md) 查缺页。不要把模拟结果宣称为上游真实事故。

固定并发和输入，将线程数降至 1 可退出此适配，保留应用侧预计算。快速模式关闭后再验证原入口。若每线程 RSS 成本过高、入口变化或原生支持已通过等价验证，撤掉线程包装，保留仍有收益的 [预计算](prerender-precomputation.md)。
