import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const scripts = "ai-plugins/common-tools/skills/release-ai-plugins/scripts";

// 只取审阅树的生成器和输入。直接读 blob，避免共享 index、换行转换和 checkout 过滤器。
export function checkReleaseCatalog(sha, cwd = process.cwd()) {
	if (!/^[a-f0-9]{40}$/.test(sha)) throw Error("需要完整发布 SHA");
	const options = { cwd, windowsHide: true, timeout: 60000, maxBuffer: 32 * 1024 * 1024 };
	const tree = execFileSync("git", ["ls-tree", "-rz", sha, "--", "ai-plugins", "pnpm-workspace.yaml"], options);
	const files = new Map();
	const dirs = new Set();
	for (const row of tree.toString().split("\0")) {
		if (!row) continue;
		const [mode, , oid] = row.slice(0, row.indexOf("\t")).split(" ");
		const path = row.slice(row.indexOf("\t") + 1);
		const skill = /^(ai-plugins\/(?:common-tools|dev-skills|low-frequency-skill)\/skills\/([^/]+))\/(.+)$/s.exec(path);
		if (skill) {
			if (!/^[a-z0-9][a-z0-9-]*$/.test(skill[2])) throw Error("非法技能目录 " + skill[1]);
			dirs.add(skill[1]);
		}
		if (
			skill?.[3] !== "SKILL.md" &&
			!["pnpm-workspace.yaml", "ai-plugins/docs/skills-catalog.md"].includes(path) &&
			!["read-skill-sources", "generate-skill-catalog", "render-skill-catalog"].some(
				(name) => path === scripts + "/" + name + ".mjs",
			)
		)
			continue;
		if (!/^100(644|755)$/.test(mode)) throw Error("拒绝非普通文件 " + path);
		files.set(path, oid);
	}
	for (const dir of dirs) if (!files.has(dir + "/SKILL.md")) throw Error("缺少技能入口 " + dir);
	for (const cli of ["read-skill-sources", "generate-skill-catalog", "render-skill-catalog"]) {
		if (!files.has(scripts + "/" + cli + ".mjs")) throw Error("发布提交缺少脚本 " + cli + ".mjs");
	}
	const data = execFileSync("git", ["cat-file", "--batch"], {
		...options,
		input: [...files.values()].join("\n") + "\n",
	});
	const root = mkdtempSync(join(tmpdir(), "release-catalog-"));
	try {
		let offset = 0;
		for (const [path, oid] of files) {
			const end = data.indexOf(10, offset);
			const [id, type, size] = data.toString("ascii", offset, end).split(" ");
			const next = end + 1 + Number(size);
			if (id !== oid || type !== "blob" || data[next] !== 10) throw Error("读取发布文件失败 " + path);
			const target = join(root, path);
			mkdirSync(dirname(target), { recursive: true });
			writeFileSync(target, data.subarray(end + 1, next), { flag: "wx" });
			offset = next + 1;
		}
		execFileSync(process.execPath, [join(root, scripts, "read-skill-sources.mjs"), "--check"], {
			...options,
			cwd: root,
			stdio: "inherit",
		});
		const catalog = spawnSync(process.execPath, [join(root, scripts, "generate-skill-catalog.mjs"), "--check"], {
			...options,
			cwd: root,
			stdio: "inherit",
		});
		if (catalog.error) throw catalog.error;
		if (catalog.status !== 0)
			console.warn("技能目录待刷新，请单独运行 node " + scripts + "/generate-skill-catalog.mjs --apply");
		return catalog.status === 0;
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}
