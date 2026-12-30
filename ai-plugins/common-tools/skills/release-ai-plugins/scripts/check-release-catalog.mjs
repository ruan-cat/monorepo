import { execFileSync } from "node:child_process";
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
			!["pnpm-workspace.yaml", "ai-plugins/skill-registry.json", "ai-plugins/docs/skills-catalog.md"].includes(path) &&
			!["read-skill-sources", "generate-skill-registry", "generate-skill-catalog", "render-skill-catalog"].some(
				(name) => path === scripts + "/" + name + ".mjs",
			)
		)
			continue;
		if (!/^100(644|755)$/.test(mode)) throw Error("拒绝非普通文件 " + path);
		files.set(path, oid);
	}
	for (const dir of dirs) if (!files.has(dir + "/SKILL.md")) throw Error("缺少技能入口 " + dir);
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
		for (const generator of ["generate-skill-registry.mjs", "generate-skill-catalog.mjs"]) {
			execFileSync(process.execPath, [join(root, scripts, generator), "--check"], {
				...options,
				cwd: root,
				stdio: "inherit",
			});
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}
