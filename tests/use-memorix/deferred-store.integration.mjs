// Opt in with Node 24 and the installed Memorix 2.7.1 CLI. Isolated data and no real model.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempDisposableSync,
	realpathSync,
	writeFileSync,
	readFileSync,
	unlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

const script = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/use-memorix/scripts/local-budget.mjs",
);
const cli = realpathSync(process.argv[2]);
assert.equal(JSON.parse(readFileSync(resolve(cli, "../../../package.json"))).version, "2.7.1");
const tmp = mkdtempDisposableSync(join(tmpdir(), "memorix-defer-"));
try {
	const cwd = join(tmp.path, "fixture");
	const data = join(tmp.path, "data");
	mkdirSync(cwd);
	const env = Object.fromEntries(
		Object.entries(process.env).filter(([k]) => /^(SystemRoot|windir|ComSpec|Path|PATHEXT|SystemDrive)$/i.test(k)),
	);
	for (const key of ["USERPROFILE", "HOME", "APPDATA", "LOCALAPPDATA", "TEMP", "TMP", "TMPDIR"]) env[key] = tmp.path;
	env.MEMORIX_DATA_DIR = data;
	env.MEMORIX_LLM = "off";
	env.MEMORIX_EMBEDDING = "off";
	execFileSync("git", ["init", "-q"], { cwd, env });
	const trace = join(tmp.path, "guard.mjs");
	// Detect launch attempts even when the child would exit before the post-check.
	writeFileSync(
		trace,
		`import cp from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const spawn = cp.spawn;
cp.spawn = (bin, args, options) => {
	if (options?.detached || args?.some(x => x.endsWith("vector-backfill-runner.js"))) {
		writeFileSync(join(process.env.TEMP, "unexpected-worker"), "1");
		throw Error("unexpected worker");
	}
	return spawn(bin, args, options);
};
syncBuiltinESMExports();`,
	);
	env.NODE_OPTIONS = "--import=" + pathToFileURL(trace).href;
	const store = [
		"memory",
		"store",
		"--cwd",
		cwd,
		"--entity",
		"test",
		"--type",
		"decision",
		"--topic-key",
		"test/color",
		"--json",
	];
	const opts = { cwd, env, encoding: "utf8", timeout: 20000, windowsHide: true };
	const { observation: original } = JSON.parse(
		execFileSync(process.execPath, [cli, ...store, "--title", "old", "--text", "old decision"], opts),
	);
	const db = new DatabaseSync(join(data, "memorix.db"));
	try {
		const add = db.prepare(
			"INSERT INTO maintenance_jobs(id,project_id,kind,dedupe_key,status,run_after,created_at,updated_at) VALUES(?,?,'vector-backfill','vector-backfill',?,0,0,0)",
		);
		for (let i = 0; i < 25; i++)
			add.run("fixture-" + i, i === 0 ? original.projectId : "another/" + i, i === 24 ? "retry" : "pending");
		const others = () =>
			db
				.prepare("SELECT * FROM maintenance_jobs WHERE kind='vector-backfill' AND project_id<>? ORDER BY id")
				.all(original.projectId);
		const prior = others();
		assert.equal(prior.length, 24);
		Object.assign(env, {
			MEMORIX_EMBEDDING: "api",
			MEMORIX_EMBEDDING_API_KEY: "fixture",
			MEMORIX_EMBEDDING_MODEL: "fixture",
			MEMORIX_EMBEDDING_BASE_URL: "http://127.0.0.1:1/v1",
			MEMORIX_EMBEDDING_DIMENSIONS: "3",
		});
		const run = (...flags) =>
			spawnSync(
				process.execPath,
				[script, "--cli", cli, ...flags, "--", ...store, "--title", "new", "--text", "new decision"],
				opts,
			);
		const blocked = run();
		assert.equal(blocked.status, 75, blocked.stderr);
		assert.match(blocked.stderr, /"due":25/);
		assert.match(blocked.stderr, /"pendingDue":24,"retryDue":1/);
		const wrong = run("--defer-backfill", "--project", "local/other");
		assert.equal(wrong.status, 75);
		const lock = join(data, ".memorix-vector-backfill.lock");
		writeFileSync(lock, "other");
		assert.equal(run("--defer-backfill", "--project", original.projectId).status, 75);
		assert.equal(readFileSync(lock, "utf8"), "other");
		unlinkSync(lock);
		assert.equal(db.prepare("SELECT title FROM observations WHERE id=?").get(original.id).title, "old");
		const ok = run("--defer-backfill", "--project", original.projectId);
		assert.equal(ok.status, 0, ok.stderr);
		const receipt = JSON.parse(ok.stdout);
		assert.equal(receipt.observation.id, original.id);
		assert.equal(receipt.upserted, true);
		assert.equal(receipt.observation.projectId, original.projectId);
		assert.match(ok.stderr, /"backfillDeferred":true/);
		assert.equal(existsSync(join(tmp.path, "unexpected-worker")), false);
		assert.equal(existsSync(lock), false);
		assert.deepEqual(others(), prior);
		assert.equal(
			db
				.prepare(
					"SELECT count(*) n FROM maintenance_jobs WHERE kind='vector-backfill' AND project_id=? AND status='pending'",
				)
				.get(original.projectId).n,
			1,
		);
		assert.equal(db.prepare("SELECT title FROM observations WHERE id=?").get(original.id).title, "new");
		console.log("PASS 25 due, one confirmed overwrite, 24 unrelated jobs unchanged, pending retained, no worker");
	} finally {
		db.close();
	}
} finally {
	tmp.remove();
}
