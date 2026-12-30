// Run from the repository root. Git selects sources, Lychee resolves links in the worktree.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { readSkillSources } from "../ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs";
import { renderSkillCatalog } from "../ai-plugins/common-tools/skills/release-ai-plugins/scripts/render-skill-catalog.mjs";

const catalog = "ai-plugins/docs/skills-catalog.md";
function onlyStaleCatalog(report) {
	const errors = Object.entries(report.error_map).flatMap(([file, issues]) =>
		issues.map(({ url }) => ({
			file: file.replaceAll("\\", "/").replace(/^\.\//, ""),
			// Node 与 Lychee 对 Windows 短目录名中的 ~ 编码不同，只比较本地文件路径。
			path: url.startsWith("file:///") ? fileURLToPath(url) : undefined,
		})),
	);
	if (!errors.length || errors.length !== report.errors || report.timeouts || report.unknown || report.unsupported)
		return false;
	const { roots, skills, sources } = readSkillSources(process.cwd());
	const candidate = renderSkillCatalog({ schemaVersion: "1", roots, skills }, sources);
	if (!existsSync(catalog)) return errors.every(({ path }) => path === resolve(catalog));

	// Only obsolete generated rows in an unchanged committed page can lag behind a rename.
	const page = readFileSync(catalog, "utf8");
	if (candidate === page) return false;
	const committed = execFileSync("git", ["show", "HEAD:" + catalog], {
		encoding: "utf8",
	});
	if (committed.replaceAll("\r\n", "\n") !== page.replaceAll("\r\n", "\n")) return false;
	const obsolete = new Set();
	for (const [, href] of page.matchAll(
		/^- \[\x60[\w-]+\x60\]\((\.\.\/(?:common-tools|dev-skills|low-frequency-skill)\/skills\/[\w-]+\/SKILL\.md)\) · 版本 /gm,
	)) {
		if (!existsSync(resolve("ai-plugins/docs", href)) && !candidate.includes("(" + href + ")"))
			obsolete.add(resolve("ai-plugins/docs", href));
	}
	return errors.every(({ file, path }) => file === catalog && obsolete.has(path));
}

const mode = process.argv[2];
if (process.argv.length > 3 || (mode && !["--list", "--dump-inputs"].includes(mode))) {
	throw new Error("Usage: node scripts/check-links.mjs [--list|--dump-inputs]");
}

// A caller may use literal paths for staging. Only our own Markdown pathspec needs globbing.
const env = { ...process.env };
for (const key of Object.keys(env)) {
	if (/^GIT_(LITERAL|NOGLOB|GLOB|ICASE)_PATHSPECS$/i.test(key)) delete env[key];
}
const raw = execFileSync(
	"git",
	["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--deduplicate", "--", "*.md"],
	{ env, maxBuffer: 16 * 1024 * 1024 },
);
const paths = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw).split("\0");
paths.pop(); // Git terminates every entry with NUL.
const inputs = paths
	.filter((path) => path !== catalog || existsSync(path))
	.map((path) => {
		// --files-from is line based and treats a leading # as a comment.
		if (/[\r\n]/.test(path) || !lstatSync(path).isFile()) {
			throw new Error(`Unsupported Markdown input: ${JSON.stringify(path)}`);
		}
		// Lychee also expands globs inside --files-from, including route names like [id].md.
		return `./${path.replace(/[\[\]*?]/g, "[$&]")}\n`;
	})
	.join("");

if (mode === "--list") {
	process.stdout.write(inputs);
} else {
	const args = ["--config", "lychee.toml", "--no-progress", "--files-from", "-"];
	if (mode === "--dump-inputs") args.push(mode);
	if (!inputs) console.error("No Markdown inputs");
	if (!mode) args.push("--format", "json");
	const result = spawnSync("lychee", args, {
		input: inputs,
		stdio: ["pipe", mode ? "inherit" : "pipe", "inherit"],
		maxBuffer: 16 * 1024 * 1024,
	});
	if (result.error) throw result.error;
	process.exitCode = result.status ?? 1;
	if (!mode && result.status === 2 && onlyStaleCatalog(JSON.parse(result.stdout))) {
		console.warn(catalog + " 待刷新，请运行 generate-skill-catalog.mjs --apply");
		process.exitCode = 0;
	} else if (!mode) {
		if (result.status === 0) {
			const report = JSON.parse(result.stdout);
			console.log(report.total + " links checked, " + report.successful + " successful");
		} else {
			process.stdout.write(result.stdout);
		}
	}
}
