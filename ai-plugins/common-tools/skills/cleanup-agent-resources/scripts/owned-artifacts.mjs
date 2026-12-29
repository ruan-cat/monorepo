// Only exact, initially absent paths. Never descend through a link or recursively remove a tree.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, readlinkSync, rmdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

function ensure(ok, name) {
	if (!ok) throw Error("临时产物未登记、已变化或受保护，保留现场：" + name);
}

function parts(name) {
	const components = name.split("/");
	ensure(name.length <= 1024 && components.length <= 32, name);
	for (const part of components) {
		ensure(part && part !== "." && !/[\\:\0-\x1f*?"<>|]|[. ]$/.test(part), name);
		ensure(
			!/^(?:\.git|\.env(?:\..*)?|\.npmrc|\.ssh|\.agent-keep|\.pnpm(?:-store)?|store|coverage|reports?|test-results|secrets?)(?:$|[._-])/i.test(
				part,
			),
			name,
		);
	}
	return components;
}

function info(root, name) {
	const path = join(root, name);
	const stat = lstatSync(path, { bigint: true, throwIfNoEntry: false });
	if (!stat) return null;
	ensure(stat.ino !== 0n, name);
	const id = [stat.dev, stat.ino, stat.birthtimeNs].join("/");
	if (stat.isDirectory()) return { id, kind: "dir" };
	if (stat.isSymbolicLink()) return { id, kind: "link", target: readlinkSync(path) };
	ensure(stat.isFile() && stat.nlink === 1n && stat.size <= 16n * 1024n * 1024n, name);
	ensure(!/\.(?:pem|key|pfx|sqlite3?|db|html?|xml|pdf|md|log)$/i.test(name), name);
	return {
		id,
		kind: "file",
		mtime: String(stat.mtimeNs),
		hash: createHash("sha256").update(readFileSync(path)).digest("hex"),
	};
}

function parents(root, name) {
	const chain = [info(root, ".")];
	let prefix = "";
	for (const part of parts(name).slice(0, -1)) {
		prefix += (prefix ? "/" : "") + part;
		const dir = info(root, prefix);
		ensure(dir?.kind === "dir", prefix);
		chain.push(dir);
	}
	return chain;
}

export function reserve(root, names) {
	ensure(names.length <= 32 && new Set(names).size === names.length, "登记范围");
	return names.map((name) => {
		const chain = parents(root, name);
		ensure(!lstatSync(join(root, name), { throwIfNoEntry: false }), name);
		return { name, chain };
	});
}

// Every leaf must be named by the producer, including empty leaf directories.
// Capture only their ancestors under a reserved root, never arbitrary siblings.
export function capture(root, reservations, leaves) {
	ensure(leaves.length <= 64, "只登记少量独占产物");
	const entries = new Map();
	for (const { name, chain } of reservations) {
		ensure(isDeepStrictEqual(chain, parents(root, name)), name);
	}
	for (const leaf of leaves) {
		const components = parts(leaf);
		const base = reservations.find(({ name }) => leaf === name || leaf.startsWith(name + "/"));
		ensure(base, leaf);
		for (let n = parts(base.name).length; n <= components.length; n++) {
			const name = components.slice(0, n).join("/");
			const stat = info(root, name);
			ensure(
				stat && (name === leaf ? stat.kind !== "dir" || !readdirSync(join(root, name)).length : stat.kind === "dir"),
				name,
			);
			entries.set(name, { name, ...stat });
		}
	}
	ensure(entries.size <= 128, "登记条目过多");
	return [...entries.values()].sort((a, b) => parts(b.name).length - parts(a.name).length);
}

export function preview(root, plan) {
	const entries = new Map(plan.entries.map((e) => [e.name, e]));
	const present = new Set();
	function visit(name) {
		const expected = entries.get(name);
		if (!lstatSync(join(root, name), { throwIfNoEntry: false })) return;
		ensure(expected, name);
		const observed = info(root, name);
		ensure(expected && !expected.done && isDeepStrictEqual({ name, ...observed }, expected), name);
		present.add(name);
		if (observed.kind === "dir") {
			for (const child of readdirSync(join(root, name))) {
				const next = name + "/" + child;
				ensure(entries.has(next), next);
				visit(next);
			}
		}
	}
	for (const { name, chain } of plan.reservations) {
		ensure(isDeepStrictEqual(chain, parents(root, name)), name);
		visit(name);
	}
	return plan.entries.filter((e) => present.has(e.name)).map((e) => e.name);
}

export function removeRecorded(root, plan, persist) {
	for (const entry of plan.entries) {
		if (entry.done) continue;
		const paths = preview(root, plan);
		if (paths.includes(entry.name)) {
			const path = join(root, entry.name);
			parents(root, entry.name);
			ensure(isDeepStrictEqual({ name: entry.name, ...info(root, entry.name) }, entry), entry.name);
			if (entry.kind === "dir") rmdirSync(path);
			else unlinkSync(path);
		}
		entry.done = true;
		persist();
	}
	preview(root, plan);
}
