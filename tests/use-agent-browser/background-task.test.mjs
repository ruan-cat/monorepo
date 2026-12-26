import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import {
	backgroundTask,
	pageCommand,
} from "../../ai-plugins/dev-skills/skills/use-agent-browser/scripts/background-task.mjs";

function page() {
	const handlers = {};
	const listen = (name, fn) => {
		handlers[name] = fn;
	};
	const win = {
		location: { href: "https://example.test/" },
		addEventListener: listen,
		document: { title: "preview", hidden: true, hasFocus: () => false, addEventListener: listen },
	};
	return { win, handlers };
}

test("标签被接手后即使重新隐藏，也拒绝继续或关闭", () => {
	for (const event of ["visibilitychange", "focus", "pagehide", "pointerdown", "input", "keydown"]) {
		const { win, handlers } = page();
		const owner = { key: "owner", url: win.location.href };
		assert.ok(pageCommand(owner, ["bind"], win).ok);
		win.document.hidden = false;
		handlers[event]({ isTrusted: true });
		win.document.hidden = true;
		assert.ok(pageCommand(owner, ["guard"], win).error, event);
	}
});

test("自动后台只操作本任务 target，前台、焦点、地址漂移或丢失标记都拒绝 close", async (t) => {
	const dir = mkdtempSync(join(tmpdir(), "uab-cdp-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const { win } = page();
	const targetId = "owned";
	const calls = [];
	const socket = async () => ({
		disconnect() {},
		async call(method, params, sessionId) {
			calls.push(method);
			if (method === "Target.createTarget") {
				assert.deepEqual(params, { url: win.location.href, background: true });
				return { targetId };
			}
			if (method === "Target.attachToTarget") {
				assert.deepEqual(params, { targetId, flatten: true });
				return { sessionId: "owned-session" };
			}
			if (method === "Runtime.evaluate") {
				assert.equal(sessionId, "owned-session");
				const value = runInNewContext(params.expression, {
					window: win,
					location: win.location,
					document: win.document,
				});
				return { result: { value } };
			}
			if (method === "Target.closeTarget") {
				assert.equal(params.targetId, targetId);
				return { success: true };
			}
			if (method === "Target.getTargets") return { targetInfos: [{ targetId: "user-owned" }] };
			assert.fail(method);
		},
	});
	const run = (...args) => backgroundTask("local", dir, "task", args, args[0] === "open", socket);
	await run("open", win.location.href);
	await run("get", "title");
	await assert.rejects(run("eval", "anything"));
	await assert.rejects(run("download", "link"));
	await assert.rejects(backgroundTask("local", dir, "other", ["close"], false, socket));
	win.document.hidden = false;
	await assert.rejects(run("close"));
	win.document.hidden = true;
	win.document.hasFocus = () => true;
	await assert.rejects(run("close"));
	win.document.hasFocus = () => false;
	win.location.href += "other";
	await assert.rejects(run("close"));
	const owner = JSON.parse(readFileSync(join(dir, "background.json"), "utf8"));
	win.location.href = owner.url;
	const value = win[owner.key];
	delete win[owner.key];
	await assert.rejects(run("close"));
	assert.ok(!calls.includes("Target.closeTarget"));
	win[owner.key] = value;
	await run("close");
	assert.equal(calls.filter((x) => x === "Target.closeTarget").length, 1);
});
