// Bounded discovery only. Never execute Git or infer ownership from a temporary path.
import { lstatSync, opendirSync, readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== "--root" || !isAbsolute(args[1]))) {
	console.error("Usage: node inspect-temp-worktrees.mjs [--root <absolute-directory>]");
	process.exit(1);
}
let root = resolve(args[1] ?? tmpdir());
// On macOS /var is an alias even for the user temp directory.
if (!args.length && process.platform === "darwin") {
	try {
		root = realpathSync(root);
	} catch {
		// The scan below will report an inaccessible root.
	}
}
const worktrees = [];
const warnings = [];
const counts = new Map();
const queue = [{ path: root, depth: 0 }];
const maxDepth = 4;
const maxDirectories = 32000;
let entriesLeft = 200000;

function checkPath(path) {
	if (process.platform === "win32" && /^\\\\/.test(path)) throw Error("network-or-device");
	const parents = [];
	for (let p = path; p !== dirname(p); p = dirname(p)) parents.push(p);
	for (const p of parents.reverse()) if (lstatSync(p).isSymbolicLink()) throw Error("link");
}

function line(file) {
	const stat = lstatSync(file);
	if (!stat.isFile() || stat.nlink !== 1 || stat.size > 8192) throw Error("unsafe-marker");
	return readFileSync(file, "utf8").replace(/\r?\n$/, "");
}

function inspect(path) {
	const marker = join(path, ".git");
	const match = /^gitdir: ([^\r\n\0]+)$/.exec(line(marker));
	if (!match) return;
	const gitDir = resolve(path, match[1]);
	if (basename(dirname(gitDir)) !== "worktrees") return;
	checkPath(gitDir);
	const commonDir = dirname(dirname(gitDir));
	const backlink = line(join(gitDir, "gitdir"));
	const common = line(join(gitDir, "commondir"));
	if (relative(marker, resolve(gitDir, backlink)) || relative(commonDir, resolve(gitDir, common))) {
		throw Error("registration-mismatch");
	}
	worktrees.push({ path, gitDir, commonDir });
	counts.set(commonDir, (counts.get(commonDir) ?? 0) + 1);
}

// Breadth first so that a large cache cannot hide adjacent checkouts.
for (const { path, depth } of queue) {
	try {
		if (!depth) checkPath(root);
		else if (lstatSync(path).isSymbolicLink()) throw Error("link");
		const marker = lstatSync(join(path, ".git"), { throwIfNoEntry: false });
		if (marker?.isFile()) inspect(path);
		if (marker || depth === maxDepth || entriesLeft < 0) continue;
		const dir = opendirSync(path);
		try {
			for (let entry; (entry = dir.readSync());) {
				if (--entriesLeft < 0 || queue.length === maxDirectories) {
					warnings.push({ path, reason: "scan-limit" });
					entriesLeft = -1;
					break;
				}
				if (entry.isDirectory() && !entry.isSymbolicLink() && entry.name !== "node_modules") {
					queue.push({ path: join(path, entry.name), depth: depth + 1 });
				}
			}
		} finally {
			dir.closeSync();
		}
	} catch (error) {
		warnings.push({ path, reason: error.code ?? error.message });
	}
}

const complete = warnings.length === 0;
const status = worktrees.length ? "ALERT" : complete ? "CLEAR" : "INCOMPLETE";
const repositories = Array.from(counts, ([commonDir, count]) => ({
	commonDir,
	count,
}));
console.log(
	JSON.stringify({
		root,
		maxDepth,
		status,
		complete,
		worktrees,
		repositories,
		warnings,
	}),
);
if (!complete) process.exitCode = 2;
