// Opt in with Node 24 and the installed Memorix CLI. No external embedding service.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempDisposableSync, realpathSync, writeFileSync, unlinkSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createServer } from "node:net";
import { once } from "node:events";

const script = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/use-memorix/scripts/memory-care.mjs");
const entry = resolve(process.argv[2]);
const cli = realpathSync(entry);
const { version } = JSON.parse(readFileSync(resolve(cli, "../../../package.json"), "utf8"));
assert.ok(["2.6.0", "2.7.1"].includes(version));
const url = pathToFileURL(resolve(cli, "../../sdk.js")).href;
const tmp = mkdtempDisposableSync(join(tmpdir(), "memorix-care-"));
const dataDir = join(tmp.path, "data");
const cwd = join(tmp.path, "fixture");
const projectId = "local/fixture";
const previous = process.cwd();
console.log("Isolated fixture", tmp.path);
try {
	mkdirSync(cwd);
	process.chdir(cwd);
	for (const key of Object.keys(process.env)) {
		if (!/^(SystemRoot|windir|ComSpec|Path|PATHEXT|TEMP|TMP|SystemDrive)$/i.test(key)) delete process.env[key];
	}
	Object.assign(process.env, {
		USERPROFILE: tmp.path,
		HOME: tmp.path,
		APPDATA: tmp.path,
		LOCALAPPDATA: tmp.path,
		MEMORIX_DATA_DIR: dataDir,
		MEMORIX_EMBEDDING: "off",
		MEMORIX_SEMANTIC_INDEX: "lancedb",
		RAYON_NUM_THREADS: "1",
		TOKIO_WORKER_THREADS: "1",
	});
	execFileSync("git", ["init", "-q"]);
	// Expose only bundled functions in this isolated test process. Keep the installed files untouched.
	registerHooks({
		load(name, ctx, next) {
			const mod = next(name, ctx);
			if (name !== url) return mod;
			return {
				...mod,
				source:
					String(mod.source) +
					"\nexport { init_server, startDashboard, getDatabase, getObservationStore, init_semantic_index, upsertSemanticVectors, closeSemanticIndexes, listSemanticVectorKeys, createSemanticIndexProfile, searchSemanticVectors };\n",
			};
		},
	});
	const sdk = await import(url);
	sdk.init_server();
	sdk.init_semantic_index();
	const client = await sdk.createMemoryClient({ projectRoot: cwd, dataDir, silent: true });
	try {
		const db = sdk.getDatabase(dataDir);
		const save = async (title, topicKey = "decision/color") =>
			(
				await client.store({
					topicKey,
					entityName: topicKey,
					type: "decision",
					title,
					narrative: "Choose " + title,
					facts: [title],
					concepts: [title],
				})
			).observation;
		const first = await save("oldcobalt");
		const other = await save("safeamber", "decision/fruit");
		const profiles = ["old", "current"].map((name) => sdk.createSemanticIndexProfile({ name, dimensions: 3 }));
		const vector = (observationId, vector, scope = projectId) => ({
			observationId,
			vector,
			projectId: scope,
			status: "active",
			visibility: "project",
		});
		for (const profile of profiles) {
			await sdk.upsertSemanticVectors(dataDir, profile, [
				vector(first.id, [1, 0, 0]),
				vector(first.id, [0, 1, 0], "local/neighbor"),
				vector(other.id, [0, 0, 1]),
			]);
		}
		await sdk.closeSemanticIndexes();
		const run = async (action, extra = [], expected = 0, scope = projectId, runtime = entry) => {
			const child = spawn(
				process.execPath,
				[script, action, "--cwd", cwd, "--cli", runtime, "--project", scope, "--id", String(first.id), ...extra],
				{ windowsHide: true, timeout: 15000, stdio: ["ignore", "pipe", "pipe"] },
			);
			let stdout = "",
				stderr = "";
			child.stdout.on("data", (data) => (stdout += data));
			child.stderr.on("data", (data) => (stderr += data));
			const [code] = await once(child, "close");
			assert.equal(code, expected, stderr);
			return expected ? stderr : JSON.parse(stdout);
		};
		const snapshot = async (name, state) => {
			const before = join(tmp.path, name + ".json");
			const backup = join(tmp.path, name + ".db");
			writeFileSync(before, JSON.stringify(state));
			await db.backup(backup);
			return ["--before", before, "--backup", backup, "--confirmed"];
		};
		const original = await run("inspect");
		assert.match(await run("inspect", [], 1, "local/neighbor"), /project mismatch/);
		assert.deepEqual(
			original.vectors.map((v) => v.count),
			[1, 1],
		);
		const args = await snapshot("first", original);
		const edit = await save("newivory");
		assert.equal(edit.id, first.id);
		const pending = await run("inspect");
		assert.equal(pending.pendingEdit, true);
		assert.equal(pending.revisions, 1);
		await run("delete", [...args, "--expect", original.fingerprint, "--port", "1"], 1);
		await sdk.upsertSemanticVectors(dataDir, profiles[1], [
			{
				...vector(edit.id, [0.5, 0.5, 0]),
				revision: sdk.getObservationStore().vectorRevision(edit),
			},
		]);
		await sdk.closeSemanticIndexes();
		const updated = await run("inspect");
		assert.equal(updated.pendingEdit, false);
		const active = updated.vectors.find((v) => !original.vectors.some((old) => old.hashes[0] === v.hashes[0]));
		assert.ok(active);
		if (version === "2.7.1") {
			const fake = join(tmp.path, "unverified", "dist", "cli");
			mkdirSync(fake, { recursive: true });
			const fakeEntry = join(fake, "index.js");
			writeFileSync(fakeEntry, "");
			for (const [name, version] of [
				["memorix", "2.7.2"],
				["other", "2.7.1"],
			]) {
				writeFileSync(resolve(fake, "../../package.json"), JSON.stringify({ name, version }));
				const reason = await run("inspect", [], 1, projectId, fakeEntry);
				assert.match(reason, /unverified runtime/);
			}
			for (const action of ["delete", "prune"]) {
				assert.match(await run(action, [...args, "--expect", updated.fingerprint], 1), /unverified runtime/);
			}
			assert.equal((await run("inspect")).fingerprint, updated.fingerprint);
			console.log("PASS 2.7.1 inspect, project scope, revisions, two vector tables, no delete/prune");
		} else {
			const prune = ["--expect", updated.fingerprint, "--keep", active.name];
			await run("prune", [...args.slice(0, -1), ...prune], 1);
			await run("prune", [...args, ...prune]);
			assert.deepEqual((await run("inspect")).vectors.map((v) => v.count).sort(), [0, 1]);
			console.log("PASS overwrite, changed revision, delayed vector, stale preview, confirmation, old profile cleanup");
			await sdk.upsertSemanticVectors(dataDir, profiles[0], [vector(first.id, [1, 0, 0])]);
			await sdk.closeSemanticIndexes();
			const portServer = createServer();
			portServer.listen(0, "127.0.0.1");
			await once(portServer, "listening");
			const port = portServer.address().port;
			await new Promise((resolve) => portServer.close(resolve));
			await sdk.startDashboard(dataDir, port, tmp.path, projectId, "fixture", false, cwd, true);
			const prior = await run("inspect");
			const consent = await snapshot("second", prior);
			await run("delete", [...consent, "--expect", prior.fingerprint, "--port", String(port)]);
			const deleted = await run("inspect");
			assert.equal(deleted.record, null);
			assert.equal(deleted.revisions, 0);
			assert.deepEqual(
				deleted.vectors.map((v) => v.count),
				[1, 1],
			);
			const nearest = (profile) => sdk.searchSemanticVectors({ dataDir, profile, vector: [1, 0, 0], projectId });
			for (const profile of profiles) assert.ok((await nearest(profile)).some((hit) => hit.observationId === first.id));
			await sdk.closeSemanticIndexes();
			const lock = join(dataDir, ".vector-merge.lock");
			writeFileSync(lock, "busy", { flag: "wx" });
			assert.match(await run("prune", [...consent, "--expect", deleted.fingerprint], 1), /backfill busy/);
			unlinkSync(lock);
			await run("prune", [...consent, "--expect", deleted.fingerprint]);
			await run("prune", [...consent, "--expect", deleted.fingerprint], 1);
			assert.deepEqual(
				(await run("inspect")).vectors.map((v) => v.count),
				[0, 0],
			);
			for (const profile of profiles) {
				const keys = await sdk.listSemanticVectorKeys(dataDir, profile);
				assert.deepEqual(
					(await nearest(profile)).map((hit) => hit.observationId),
					[other.id],
				);
				assert.deepEqual(new Set(keys), new Set(["local/neighbor:" + first.id, projectId + ":" + other.id]));
			}
			assert.equal((await client.get(other.id)).title, "safeamber");
			console.log(
				"PASS native Dashboard delete, revision cascade, two LanceDB tables, replay rejected, both controls retained",
			);
		}
	} finally {
		await sdk.closeSemanticIndexes();
		await client.close();
	}
} finally {
	process.chdir(previous);
	tmp.remove();
}
// The native standalone dashboard has no exported stop method. This process owns the fixture only.
process.exit(0);
