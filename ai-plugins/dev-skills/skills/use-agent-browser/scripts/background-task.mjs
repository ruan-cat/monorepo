import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

/** 在任务页面中一次完成保护检查与 DOM 操作。离开后台即永久撤销当前页的操作权。 */
export function pageCommand({ key, url }, [command, arg, value], win = window) {
	const doc = win.document;
	const idle = () => doc.hidden && !doc.hasFocus() && win.location.href === url;
	if (!idle()) return { error: "页面不在后台、已获得焦点或地址变化，保留现场。" };
	if (command === "bind" && !win[key]) {
		const owner = { refs: new Map(), next: 0 };
		win[key] = owner;
		const revoke = () => {
			owner.revoked = true;
		};
		doc.addEventListener(
			"visibilitychange",
			() => {
				if (!doc.hidden) revoke();
			},
			true,
		);
		win.addEventListener("focus", revoke);
		win.addEventListener("pagehide", revoke);
		for (const event of ["pointerdown", "keydown", "input"])
			doc.addEventListener(
				event,
				(e) => {
					if (e.isTrusted) revoke();
				},
				true,
			);
	}
	const state = win[key];
	if (!state || state.revoked) return { error: "任务页已被接手、重载或失去归属，保留现场。" };
	if (command === "bind" || command === "guard") return { ok: true };
	if (command === "get" && arg === "title") return { text: doc.title };
	if (command === "get" && arg === "url") return { text: win.location.href };
	if (command === "snapshot") {
		state.refs.clear();
		const elements = doc.querySelectorAll("a[href],button,input,textarea,select,[role=button],[role=link]");
		const refs = [];
		for (const el of elements) {
			if (!el.getClientRects().length || el.closest("[inert],[hidden]")) continue;
			const ref = "@e" + ++state.next;
			state.refs.set(ref, el);
			refs.push(
				ref +
					" " +
					el.localName +
					" " +
					(el.getAttribute("aria-label") || el.innerText || el.placeholder || "").trim().slice(0, 120),
			);
		}
		return { text: (arg ? "" : doc.body.innerText + "\n") + refs.join("\n") };
	}
	const select = (selector) => (selector?.startsWith("@") ? state.refs.get(selector) : doc.querySelector(selector));
	if (command === "get" && arg === "text" && !value) return { text: doc.body.innerText };
	const el = command === "press" ? state.last || doc.activeElement : select(command === "get" ? value : arg);
	if (!el?.isConnected) return { error: "元素不存在或引用过期，请重新 snapshot。" };
	if (command === "get") return { text: el.innerText };
	if (
		el.closest("a,form,[form],input[type=file],input[type=password],input[type=submit],[download]") ||
		el.matches(":disabled")
	)
		return { error: "此元素可能跳转、提交或打开系统窗口，请用独立无头任务。" };
	if (command === "click") {
		if (!el.matches("button,input[type=button],input[type=checkbox],input[type=radio],[role=button]"))
			return { error: "后台只允许单页普通按钮、单选和复选操作。" };
		el.click();
		state.last = doc.activeElement;
	}
	if (command === "fill") {
		if (!el.matches("textarea,input:is([type=text],[type=search],[type=url],[type=email],:not([type]))") || el.readOnly)
			return { error: "仅支持可编辑普通文本框。" };
		el.value = value;
		el.dispatchEvent(new win.Event("input", { bubbles: true }));
		state.last = el;
	}
	if (command === "press") {
		if (!/^(?:Control\+k|Escape|ArrowUp|ArrowDown|Enter|\/)$/.test(arg))
			return { error: "不支持该按键，请用独立无头任务。" };
		el.dispatchEvent(
			new win.KeyboardEvent("keydown", {
				key: arg === "Control+k" ? "k" : arg,
				ctrlKey: arg === "Control+k",
				bubbles: true,
				cancelable: true,
			}),
		);
	}
	return { ok: true };
}

/** 只和固定回环浏览器交互，所有页面命令都带刚绑定的 sessionId。 */
async function connect(endpoint) {
	const ws = new WebSocket(endpoint);
	let sequence = 0;
	const fail = () => new Error("后台 CDP 连接异常或超时，保留现场，不切换实例。");
	const exchange = (send) =>
		new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				ws.close();
				reject(fail());
			}, 10000);
			const done = (value) => {
				clearTimeout(timer);
				value ? resolve(value) : reject(fail());
			};
			ws.onerror = ws.onclose = () => done();
			if (!send) {
				ws.onopen = () => done(true);
				return;
			}
			ws.onmessage = ({ data }) => {
				const result = JSON.parse(data);
				if (result.id === send.id) done(result.result);
			};
			ws.send(JSON.stringify(send));
		});
	await exchange();
	return {
		disconnect: () => ws.close(),
		call: (method, params, sessionId) => exchange({ id: ++sequence, method, params, sessionId }),
	};
}

export async function backgroundTask(endpoint, runtime, task, args, fresh, openSocket = connect) {
	const [command, arg] = args;
	const supported =
		{ open: 2, goto: 2, click: 2, fill: 3, press: 2, close: 1, screenshot: 2 }[command] === args.length ||
		(command === "get" &&
			((args.length === 2 && ["title", "url", "text"].includes(arg)) || (arg === "text" && args.length === 3))) ||
		(command === "snapshot" && (args.length === 1 || (args.length === 2 && arg === "-i"))) ||
		(command === "wait" && args.length === 2 && /^\d{1,5}$/.test(arg) && Number(arg) <= 10000);
	if (!supported || fresh !== ["open", "goto"].includes(command))
		throw new Error("后台任务只支持一次导航和安全命令子集，请另用 --headless 隔离任务。");
	const file = join(runtime, "background.json");
	let owner;
	if (fresh) {
		const url = new URL(arg);
		if (!["https:", "http:"].includes(url.protocol) || url.username || url.password)
			throw new Error("后台仅支持不含凭据的 HTTP(S) 地址。");
		owner = { task, key: "__uab_" + randomUUID(), url: url.href };
	} else {
		const info = lstatSync(file);
		if (!info.isFile() || info.nlink !== 1) throw new Error("后台记录异常。");
		owner = JSON.parse(readFileSync(file, "utf8"));
		if (owner.task !== task || !owner.targetId || !owner.key || !owner.url) throw new Error("后台任务归属不符。");
	}
	const { call, disconnect } = await openSocket(endpoint);
	try {
		if (fresh) {
			const { targetId } = await call("Target.createTarget", { url: arg, background: true });
			owner.targetId = targetId;
			writeFileSync(file, JSON.stringify(owner), { flag: "wx", mode: 0o600 });
		}
		const { targetId } = owner;
		const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
		if (!sessionId) throw new Error("无法绑定后台目标。");
		const page = async (actions) => {
			const expression =
				"(" + pageCommand.toString() + ")(" + JSON.stringify(owner) + "," + JSON.stringify(actions) + ")";
			const reply = await call("Runtime.evaluate", { expression, returnByValue: true }, sessionId);
			const value = reply.result?.value;
			if (!value || value.error) throw new Error(value?.error || "页面操作失败，保留现场。");
			return value.text;
		};
		if (fresh) {
			for (let i = 0; i < 50; i++) {
				const { result } = await call(
					"Runtime.evaluate",
					{ expression: 'location.href !== "about:blank" && document.readyState !== "loading"', returnByValue: true },
					sessionId,
				);
				if (result.value) break;
				await sleep(100);
			}
			await page(["bind"]);
			console.log(await page(["get", "title"]));
			return;
		}
		await page(["guard"]);
		if (command === "close") {
			const result = await call("Target.closeTarget", { targetId });
			if (!result.success) throw new Error("无法确认关闭后台目标。");
			for (let i = 0; i < 10; i++) {
				await sleep(100);
				const { targetInfos } = await call("Target.getTargets", { filter: [{ type: "page" }] });
				if (!targetInfos.some((t) => t.targetId === targetId)) return;
			}
			throw new Error("后台标签关闭后仍存在。");
		}
		if (command === "screenshot") {
			const { cssVisualViewport: viewport } = await call("Page.getLayoutMetrics", {}, sessionId);
			const clip = {
				x: viewport.pageX,
				y: viewport.pageY,
				width: viewport.clientWidth,
				height: viewport.clientHeight,
				scale: 1,
			};
			await page(["guard"]);
			const { data } = await call(
				"Page.captureScreenshot",
				{ format: "png", captureBeyondViewport: true, clip },
				sessionId,
			);
			await page(["guard"]);
			writeFileSync(arg, Buffer.from(data, "base64"), { flag: "wx" });
			console.log(arg);
			return;
		}
		if (command === "wait") await sleep(Number(arg));
		else console.log((await page(args)) ?? "OK");
		await page(["guard"]);
	} finally {
		disconnect();
	}
}
