import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const scripts = "ai-plugins/common-tools/skills/release-ai-plugins/scripts";
const catalog = scripts + "/generate-skill-catalog.mjs";
const registry = scripts + "/generate-skill-registry.mjs";
const inputs = new Set([
	"ai-plugins/skill-registry.json",
	"ai-plugins/docs/skills-catalog.md",
	catalog,
	registry,
	scripts + "/read-skill-sources.mjs",
	scripts + "/render-skill-catalog.mjs",
]);
const skill = /^(ai-plugins\/(?:common-tools|dev-skills|low-frequency-skill)\/skills\/([^/]+))\/(.+)$/s;
function relevant(path) {
	return inputs.has(path) || skill.exec(path)?.[3] === "SKILL.md";
}

// 继承 Git 给本次 commit 的 GIT_INDEX_FILE，包括 --only 的临时索引。
function paths(...args) {
	return execFileSync("git", [...args, "-z", "--", "ai-plugins"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 })
		.split("\0")
		.filter(Boolean);
}

function snapshot(root) {
	const files = [];
	for (const record of paths("ls-files", "--stage")) {
		const [mode, oid, stage] = record.slice(0, record.indexOf("\t")).split(" ");
		const path = record.slice(record.indexOf("\t") + 1);
		const match = skill.exec(path);
		if (match) {
			if (!/^[a-z0-9][a-z0-9-]*$/.test(match[2])) throw Error("非法技能目录 " + match[1]);
			// 只删 SKILL.md、仍留附件的目录也应交给生成器检查。
			mkdirSync(join(root, match[1]), { recursive: true });
		}
		if (!relevant(path)) continue;
		if (stage !== "0" || !["100644", "100755"].includes(mode)) throw Error("暂存项不是普通文件 " + path);
		files.push({ path, oid });
	}
	// 直接读取索引记录的 blob，避免工作区内容、检出过滤器或换行转换污染待提交字节。
	const data = execFileSync("git", ["cat-file", "--batch"], {
		input: files.map(({ oid }) => oid + "\n").join(""),
		maxBuffer: 32 * 1024 * 1024,
	});
	let offset = 0;
	for (const { path, oid } of files) {
		const end = data.indexOf(10, offset);
		const [hash, type, size] = data.toString("ascii", offset, end).split(" ");
		if (end < 0 || hash !== oid || type !== "blob" || !/^\d+$/.test(size)) throw Error("读取暂存对象失败 " + path);
		offset = end + 1 + Number(size);
		if (data[offset] !== 10) throw Error("暂存对象不完整 " + path);
		const target = join(root, path);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, data.subarray(end + 1, offset), { flag: "wx" });
		offset++;
	}
	writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: []\n");
}

function check() {
	if (!paths("diff", "--cached", "--name-only", "--no-renames").some(relevant)) return;
	const root = mkdtempSync(join(tmpdir(), "staged-skills-"));
	try {
		snapshot(root);
		for (const generator of [registry, catalog]) {
			const result = spawnSync(process.execPath, [generator, "--check"], { cwd: root, stdio: "inherit" });
			if (result.error) throw result.error;
			if (result.status !== 0) throw Error("请按 docs/agent-maintenance.md 核对并暂存对应的注册表、技能目录和源码。");
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}

try {
	check();
} catch (error) {
	console.error("[pre-commit] 技能分发暂存检查失败：" + error.message);
	process.exitCode = 1;
}
