import { execFileSync, spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, test } from "vitest";

const script = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/use-memorix/scripts/remote-write.mjs",
);
const fake = `
import { appendFileSync, readFileSync } from 'node:fs';
const args = process.argv.slice(2);
appendFileSync(process.env.FAKE_LOG, JSON.stringify(args) + '\\n');
const flag = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
if (args[0] === 'memory' && args.includes('--help')) {
  console.log('memory operation --operation-id --expected-revision'); process.exit(0);
}
const mode = JSON.parse(readFileSync(process.env.FAKE_MODE, 'utf8'));
if (args[0] === 'memory' && args[1] === 'search') {
  if (flag('--cwd') !== process.env.FAKE_PROJECT || flag('--query') !== '*' || flag('--limit') !== '1' || !args.includes('--json')) process.exit(7);
  console.log(JSON.stringify({ project: { id: mode.project || 'org/repo', rootPath: process.env.FAKE_PROJECT }, entries: [] }));
  process.exit(0);
}
const operationId = flag('--operation-id');
if (flag('--cwd') !== process.env.FAKE_PROJECT || !args.includes('--json') || !operationId) process.exit(7);
const action = args[1] === 'operation' ? (mode.action || 'store') : (args[1] === 'resolve' && flag('--status') === 'archived' ? 'archive' : args[1]);
const ids = (mode.ids || flag('--ids') || flag('--id') || '7').split(',').map(Number);
const status = mode.receiptStatus || (action === 'store' ? 'active' : action === 'resolve' ? 'resolved' : 'archived');
const receipt = { operationId, action, changes: ids.map(id => ({ id, revisionCount: 1, status, changed: true, historyRemoved: action === 'store' ? 0 : 1 })) };
if (args[0] === 'memory' && args[1] === 'operation') {
  if (mode.lookup === 'found') console.log(JSON.stringify({ project: { id: mode.lookupProject || mode.project || 'org/repo', rootPath: process.env.FAKE_PROJECT }, receipt, replayed: true }));
  else { console.error(JSON.stringify({ outcome: mode.lookup === 'not_found' ? 'not_found' : 'unknown', operationId, error: mode.lookup === 'not_found' ? 'not_found' : 'lost' })); process.exitCode = 1; }
} else if (args[0] === 'memory' && ['store', 'resolve', 'archive'].includes(args[1])) {
  if (mode.write === 'success') console.log(JSON.stringify({ project: { id: mode.project || 'org/repo', rootPath: process.env.FAKE_PROJECT }, receipt, replayed: false }));
  else { console.error(JSON.stringify({ outcome: 'unknown', operationId, error: 'lost' })); process.exitCode = 1; }
} else process.exitCode = 8;
`;

describe("use-memorix remote write recovery", () => {
	let temp = "";
	afterEach(() => {
		if (temp) rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
		temp = "";
	});

	function fixture() {
		temp = realpathSync(mkdtempSync(join(tmpdir(), "mx-write-recovery-")));
		const home = join(temp, "home"),
			cwd = join(temp, "project"),
			cli = join(temp, "fake.mjs");
		mkdirSync(home);
		mkdirSync(cwd);
		mkdirSync(join(home, ".memorix"));
		const inherited = Object.fromEntries(
			["PATH", "Path", "PATHEXT", "SystemRoot", "WINDIR", "ComSpec", "TMP", "TEMP"]
				.filter((name) => process.env[name] !== undefined)
				.map((name) => [name, process.env[name]]),
		);
		const env = {
			...inherited,
			HOME: home,
			USERPROFILE: home,
			HOMEPATH: home,
			GIT_CONFIG_NOSYSTEM: "1",
			GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
			GIT_TERMINAL_PROMPT: "0",
			FAKE_PROJECT: cwd,
			FAKE_LOG: join(temp, "calls.jsonl"),
			FAKE_MODE: join(temp, "mode.json"),
		};
		execFileSync("git", ["init", "-q", cwd], { env, stdio: "pipe" });
		execFileSync("git", ["-C", cwd, "remote", "add", "origin", "https://example.invalid/org/repo.git"], {
			env,
			stdio: "pipe",
		});
		writeFileSync(cli, fake);
		const profile = (enabled: boolean, write: boolean) =>
			writeFileSync(
				join(home, ".memorix", "remote.json"),
				JSON.stringify({ enabled, write, endpoint: "http://127.0.0.1:3211/mcp" }),
			);
		const mode = (lookup: string, write = "unknown", extra: Record<string, unknown> = {}) =>
			writeFileSync(env.FAKE_MODE, JSON.stringify({ lookup, write, ...extra }));
		const run = (action: string, ...args: string[]) =>
			spawnSync(process.execPath, [script, action, "--cwd", cwd, "--cli", cli, ...args], {
				cwd,
				env,
				encoding: "utf8",
				timeout: 10000,
			});
		const calls = (): string[][] =>
			existsSync(env.FAKE_LOG)
				? readFileSync(env.FAKE_LOG, "utf8")
						.trim()
						.split("\n")
						.map((line) => JSON.parse(line))
				: [];
		profile(true, true);
		mode("unavailable");
		return { profile, mode, run, calls, home, cwd, env };
	}
	const writes = (calls: string[][]) =>
		calls.filter((args) => args[0] === "memory" && ["store", "resolve", "archive"].includes(args[1]));
	const lookups = (calls: string[][]) => calls.filter((args) => args[0] === "memory" && args[1] === "operation");
	const operationId = (args: string[]) => args[args.indexOf("--operation-id") + 1];
	const input = [
		"--confirmed",
		"--text",
		"Synthetic decision",
		"--title",
		"Decision",
		"--entity",
		"catalog",
		"--type",
		"decision",
		"--topic-key",
		"decision",
	];

	test("recovers a lost receipt across processes without issuing another write", () => {
		const f = fixture();
		expect(f.run("store", ...input).status).not.toBe(0);
		const first = writes(f.calls());
		expect(first).toHaveLength(1);
		const id = operationId(first[0]);
		expect(id).toBeTruthy();
		expect(lookups(f.calls()).length).toBeGreaterThan(0);
		expect(lookups(f.calls()).every((args) => operationId(args) === id)).toBe(true);
		f.mode("found");
		expect(f.run("recover").status).toBe(0);
		expect(writes(f.calls())).toHaveLength(1);
		expect(operationId(lookups(f.calls()).at(-1)!)).toBe(id);
	});

	test("retries a confirmed identical request with the original key after not_found", () => {
		const f = fixture();
		expect(f.run("store", ...input).status).not.toBe(0);
		const id = operationId(writes(f.calls())[0]);
		f.mode("not_found", "success");
		expect(f.run("store", ...input).status).toBe(0);
		const sent = writes(f.calls());
		expect(sent).toHaveLength(2);
		expect(operationId(sent[1])).toBe(id);
	});

	test("does not reuse a pending key for different content", () => {
		const f = fixture();
		expect(f.run("store", ...input).status).not.toBe(0);
		const id = operationId(writes(f.calls())[0]);
		f.mode("not_found", "success");
		const changed = f.run(
			"store",
			"--confirmed",
			"--text",
			"Different synthetic decision",
			"--title",
			"Decision",
			"--entity",
			"catalog",
			"--type",
			"decision",
			"--topic-key",
			"decision",
		);
		expect(changed.status).not.toBe(0);
		expect(writes(f.calls()).map(operationId)).toEqual([id]);
	});

	test("uses the same pending operation across SSH and HTTPS and stores no plaintext payload", () => {
		const f = fixture();
		expect(f.run("store", ...input).status).toBe(1);
		const dir = join(f.home, ".memorix", "remote-pending");
		const files = readdirSync(dir);
		expect(files).toHaveLength(1);
		const raw = readFileSync(join(dir, files[0]), "utf8");
		expect(raw).not.toContain("Synthetic decision");
		expect(raw).not.toContain("example.invalid");
		expect(raw).not.toContain("127.0.0.1");
		expect(Object.keys(JSON.parse(raw)).sort()).toEqual(["action", "digest", "operationId", "projectHash", "target"]);
		execFileSync("git", ["-C", f.cwd, "remote", "set-url", "origin", "git@example.invalid:org/repo.git"], {
			env: f.env,
			stdio: "pipe",
		});
		f.mode("found");
		expect(f.run("recover").status).toBe(0);
		expect(readdirSync(dir)).toHaveLength(0);
		expect(lookups(f.calls()).map(operationId)).toEqual([
			operationId(writes(f.calls())[0]),
			operationId(writes(f.calls())[0]),
		]);
	});

	test("does not let an invalid or unconfirmed transition create a pending write", () => {
		const f = fixture();
		for (const args of [
			["archive", "--id", "5"],
			["resolve", "--confirmed", "--ids", "1,1"],
			["archive", "--confirmed", "--id", "2", "--status", "resolved"],
			["store", ...input, "--visibility", "personal"],
		]) {
			expect(f.run(args[0], ...args.slice(1)).status).not.toBe(0);
		}
		expect(writes(f.calls())).toHaveLength(0);
		expect(JSON.parse(f.run("recover").stdout)).toEqual({ pending: false });
	});

	test("requires confirmation, rejects manual keys and refuses disabled writes", () => {
		const f = fixture();
		expect(f.run("store", "--text", "Unconfirmed").status).not.toBe(0);
		expect(f.run("store", ...input, "--operation-id", "manual").status).not.toBe(0);
		f.profile(true, false);
		expect(f.run("store", ...input).status).not.toBe(0);
		f.profile(false, true);
		expect(f.run("store", ...input).status).not.toBe(0);
		expect(writes(f.calls())).toHaveLength(0);
	});

	test("refuses a changed binding and can recover once the original binding returns", () => {
		const f = fixture();
		expect(f.run("store", ...input).status).not.toBe(0);
		const dir = join(f.home, ".memorix", "remote-pending");
		const saved = readFileSync(join(dir, readdirSync(dir)[0]), "utf8");
		const calls = lookups(f.calls()).length;
		f.mode("found", "unknown", { project: "org/other" });
		expect(f.run("recover").status).not.toBe(0);
		expect(lookups(f.calls())).toHaveLength(calls);
		expect(readFileSync(join(dir, readdirSync(dir)[0]), "utf8")).toBe(saved);
		f.mode("found");
		expect(f.run("recover").status).toBe(0);
		expect(readdirSync(dir)).toHaveLength(0);
	});

	test.each([{ lookupProject: "org/other" }, { receiptStatus: "archived" }])(
		"retains pending on a mismatched lookup receipt %j",
		(extra) => {
			const f = fixture();
			expect(f.run("store", ...input).status).not.toBe(0);
			const dir = join(f.home, ".memorix", "remote-pending");
			const saved = readFileSync(join(dir, readdirSync(dir)[0]), "utf8");
			f.mode("found", "unknown", extra);
			expect(f.run("recover").status).not.toBe(0);
			expect(readFileSync(join(dir, readdirSync(dir)[0]), "utf8")).toBe(saved);
		},
	);

	test.each([
		{ action: "resolve", status: "resolved", id: "5" },
		{ action: "archive", status: "archived", id: "6" },
	])("accepts confirmed $action receipts and never retries a changed target", ({ action, status, id }) => {
		const f = fixture();
		const args = ["--confirmed", "--id", id];
		expect(f.run(action, ...args).status).not.toBe(0);
		const initial = writes(f.calls())[0];
		const original = operationId(initial);
		f.mode("found", "unknown", { action, ids: String(Number(id) + 1) });
		expect(f.run("recover").status).toBe(1);
		expect(readdirSync(join(f.home, ".memorix", "remote-pending"))).toHaveLength(1);
		f.mode("not_found", "success", { action, ids: id });
		expect(f.run(action, "--confirmed", "--id", String(Number(id) + 1)).status).not.toBe(0);
		expect(writes(f.calls())).toHaveLength(1);
		const retried = f.run(action, ...args);
		expect(retried.status).toBe(0);
		const output = JSON.parse(retried.stdout);
		expect(output.receipt).toMatchObject({
			operationId: original,
			action,
			changes: [{ id: Number(id), status, changed: true, historyRemoved: 1 }],
		});
		expect(operationId(writes(f.calls())[1])).toBe(original);
	});
});
