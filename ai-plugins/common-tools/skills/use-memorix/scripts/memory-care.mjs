// Local Memorix. Only inspect has been verified on 2.7.1.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { lanceRoot } from "./dual-search.mjs";

const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const json = (file) => JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
function check(ok, reason) {
	if (!ok) throw new Error(reason);
}

function readPrimary(file, project, id) {
	const db = new DatabaseSync(file, { readOnly: true });
	try {
		db.exec("BEGIN");
		const row = db.prepare("SELECT * FROM observations WHERE id=?").get(id);
		check(!row || (row.projectId === project && (row.visibility ?? "project") === "project"), "scope");
		const revisions = db
			.prepare("SELECT * FROM observation_revisions WHERE observation_id=? ORDER BY revision")
			.all(id);
		check(
			revisions.every((item) => item.project_id === project),
			"revision scope",
		);
		const jobs = db
			.prepare(`SELECT kind,status FROM maintenance_jobs WHERE project_id=? AND status <> 'completed'
			AND (kind='vector-backfill' OR dedupe_key=?) ORDER BY kind,status`)
			.all(project, "observation-project:" + id);
		return {
			record: row
				? {
						created: row.createdAt,
						revision: row.revisionCount,
						state: row.status,
						topic: row.topicKey ? hash(row.topicKey) : null,
						digest: hash(row),
						text: hash([row.title, row.narrative, ...JSON.parse(row.facts)].join(" ")),
					}
				: null,
			revisions: revisions.length,
			history: hash(revisions),
			jobs,
			pendingEdit: !!db
				.prepare("SELECT 1 FROM meta WHERE key=?")
				.get("vector-edit:" + Buffer.from(project).toString("hex").toUpperCase() + ":" + id),
		};
	} finally {
		db.close();
	}
}

async function scan(connection, filter) {
	if (!connection) return [];
	const names = new Set();
	let pageToken;
	do {
		const page = await connection.listTables({ pageToken, limit: 100 });
		for (const name of page.tables) {
			if (!name.startsWith("observations_")) continue;
			check(/^observations_[a-f0-9]{20}$/.test(name) && !names.has(name), "table schema");
			names.add(name);
		}
		pageToken = page.pageToken;
	} while (pageToken);
	const results = [];
	for (const name of [...names].sort()) {
		const table = await connection.openTable(name);
		try {
			const rows = await table.query().where(filter).select(["vector", "status", "visibility"]).toArray();
			check(rows.length === (await table.countRows(filter)), "incomplete vector read");
			const hashes = rows
				.map((row) => {
					const values = Array.from(row.vector);
					check(
						values.length && values.every(Number.isFinite) && row.visibility === "project",
						"vector schema or scope",
					);
					return hash(values);
				})
				.sort();
			results.push({ name, count: hashes.length, hashes, active: rows.filter((r) => r.status === "active").length });
		} finally {
			table.close();
		}
	}
	return results;
}

async function main() {
	const options = Object.fromEntries(
		["cwd", "cli", "project", "id", "port", "before", "backup", "expect", "keep"].map((key) => [
			key,
			{ type: "string" },
		]),
	);
	const { values: args, positionals } = parseArgs({
		options: { ...options, confirmed: { type: "boolean" } },
		allowPositionals: true,
	});
	const [action] = positionals;
	check(positionals.length === 1 && ["inspect", "delete", "prune"].includes(action), "inspect | delete | prune");
	const remote = join(homedir(), ".memorix", "remote.json");
	check(!existsSync(remote) || json(remote).enabled === false, "remote or ambiguous configuration");
	const id = Number(args.id);
	check(Number.isSafeInteger(id) && id > 0 && String(id) === args.id, "single numeric id");
	check(isAbsolute(args.cwd) && isAbsolute(args.cli) && args.project, "absolute paths and project required");
	const cwd = realpathSync(args.cwd);
	const cli = realpathSync(args.cli);
	const pkg = resolve(cli, "../../..");
	const meta = json(join(pkg, "package.json"));
	const inspect271 = action === "inspect" && meta.version === "2.7.1";
	check(
		meta.name === "memorix" && (meta.version === "2.6.0" || inspect271) && cli === join(pkg, "dist", "cli", "index.js"),
		"unverified runtime",
	);
	const reader = inspect271 ? lanceRoot(args.cli) : undefined;
	const { detectProject } = await import(pathToFileURL(join(pkg, "dist", "sdk.js")));
	check(typeof detectProject === "function", "unverified project API");
	const project = detectProject(cwd);
	check(project?.id === args.project && realpathSync(project.rootPath) === cwd, "project mismatch");
	const root = process.env.MEMORIX_DATA_DIR ?? join(homedir(), ".memorix", "data");
	check(isAbsolute(root), "data root");
	const data = realpathSync(root);
	const file = join(data, "memorix.db");
	check(realpathSync(file) === file, "database link");
	const index = join(data, "semantic-index");
	const filter = "project_id = '" + project.id.replaceAll("'", "''") + "' AND observation_id = " + id;
	const binding = hash([cwd, data, cli, project.id, id]);
	const primary = () => readPrimary(file, project.id, id);
	const initial = primary();
	let connection, lockOwner;
	const lock = join(data, ".vector-merge.lock");
	try {
		if (existsSync(index)) {
			check(realpathSync(index) === index && lstatSync(index).isDirectory(), "index path");
			const load = createRequire(cli);
			if (!reader && inspect271) {
				try {
					load.resolve("@lancedb/lancedb");
				} catch {
					check(false, "LanceDB unavailable: verify the installed CLI path and @lancedb/lancedb dependency");
				}
			}
			const lance = load(reader ? join(reader, "@lancedb", "lancedb") : "@lancedb/lancedb");
			check(typeof lance.connect === "function", "unverified LanceDB API");
			connection = await lance.connect(index, { readConsistencyInterval: 0 });
		}
		const vectors = await scan(connection, filter);
		const state = { binding, project: project.id, id, ...initial, vectors, indexPresent: !!connection };
		const receipt = { ...state, fingerprint: hash(state) };
		check(hash(initial) === hash(primary()), "concurrent change");
		if (action === "inspect") return receipt;

		check(args.confirmed && args.expect === receipt.fingerprint, "confirmation or preview changed");
		const { fingerprint, ...prior } = json(args.before);
		check(prior.binding === binding && prior.record && hash(prior) === fingerprint, "invalid prior inspection");
		const copy = realpathSync(args.backup);
		check(
			copy !== file && !copy.startsWith(data + "/") && !copy.startsWith(data + "\\"),
			"independent backup required",
		);
		check(statSync(copy).ino !== statSync(file).ino, "backup aliases primary");
		const saved = readPrimary(copy, project.id, id);
		check(saved.record?.digest === prior.record.digest && saved.history === prior.history, "backup differs");
		check(
			!existsSync(lock) && !initial.jobs.some((job) => job.kind === "vector-backfill" && job.status !== "failed"),
			"backfill busy",
		);
		if (action === "delete") {
			check(fingerprint === args.expect && !args.keep && prior.record.state === "active", "delete scope");
			check(/^[1-9]\d{0,4}$/.test(args.port) && Number(args.port) <= 65535, "port");
			const url = "http://127.0.0.1:" + args.port + "/api/";
			const request = async (path, method) => {
				const res = await fetch(url + path, { method, redirect: "error", signal: AbortSignal.timeout(8000) });
				check(res.status === 200, "dashboard response");
				return res.json();
			};
			const info = await request("project", "GET");
			check(
				info.mode === "standalone" && info.resolved && info.id === project.id && realpathSync(info.rootPath) === cwd,
				"dashboard binding",
			);
			const current = (await request("observations", "GET")).find((row) => row.id === id);
			check(
				current?.projectId === project.id &&
					current.createdAt === initial.record.created &&
					current.revisionCount === initial.record.revision &&
					hash([current.title, current.narrative, ...current.facts].join(" ")) === initial.record.text,
				"dashboard record differs",
			);
			check(hash(primary()) === hash(initial), "record changed");
			const result = await request("observations/" + id, "DELETE");
			check(result.ok === true && result.deleted === id, "unknown delete result");
			const after = primary();
			check(!after.record && !after.revisions, "primary not removed");
			return { primary: "deleted", id, next: "inspect all profiles and verify retrieval" };
		}

		// Drop only unchanged old rows. A newly appeared or changed row needs investigation.
		const live = initial.record;
		if (live) {
			check(
				live.state === "active" &&
					live.topic &&
					live.topic === prior.record.topic &&
					live.created === prior.record.created &&
					live.revision === prior.record.revision + 1 &&
					live.text !== prior.record.text,
				"not the reviewed replacement",
			);
			const keep = vectors.find((v) => v.name === args.keep);
			check(
				!initial.pendingEdit &&
					keep?.count === 1 &&
					keep.active === 1 &&
					!prior.vectors.some((v) => v.hashes.includes(keep.hashes[0])),
				"unverified active vector",
			);
		} else check(!args.keep && !initial.revisions, "delete incomplete");
		const targets = vectors.filter((v) => v.count && v.name !== args.keep);
		check(
			targets.length && targets.every((v) => prior.vectors.some((old) => hash(v) === hash(old))),
			"no exact residual set",
		);
		const owner = JSON.stringify({ pid: process.pid, time: Date.now() });
		writeFileSync(lock, owner, { flag: "wx" });
		lockOwner = owner;
		check(hash(await scan(connection, filter)) === hash(vectors), "vectors changed");
		for (const target of targets) {
			const table = await connection.openTable(target.name);
			try {
				check(hash(primary()) === hash(initial) && readFileSync(lock, "utf8") === owner, "record or lock changed");
				await table.delete(filter);
				check((await table.countRows(filter)) === 0, "vector remains");
			} finally {
				table.close();
			}
		}
		return { pruned: targets.map((v) => v.name), id, next: "repeat inspect from a fresh process" };
	} finally {
		if (lockOwner && readFileSync(lock, "utf8") === lockOwner) unlinkSync(lock);
		connection?.close();
	}
}

try {
	console.log(JSON.stringify(await main()));
} catch (error) {
	// Native errors can contain paths, SQL and private data.
	console.error(
		JSON.stringify({
			status: "BLOCKED",
			reason: error.stack?.split("\n")[1]?.includes("at check ") ? error.message : "input or backend unavailable",
			next: "inspect before retry",
		}),
	);
	process.exitCode = 1;
}
