import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseGitCommit } from "changelogen";

const stable = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
const sections = {
	breaking: "💥 破坏性变更",
	feat: "✨ 新增功能",
	fix: "🐞 问题修复",
	perf: "🎈 性能优化",
	i18n: "🌐 本地化",
};

export function checkVersion(current, next, tags, reachable) {
	if (![current, next].every((value) => stable.test(value))) throw Error("请指定完整的 X.Y.Z 版本号");
	const compare = (a, b) => a.localeCompare(b, "en", { numeric: true });
	if (compare(next, current) <= 0) throw Error("新版本必须高于当前版本");
	if (tags.includes(`site-v${next}`)) throw Error("目标标签已经存在");
	if (current === "0.0.0") {
		if (tags.length) throw Error("已有站点标签，不能按首版处理");
		return;
	}
	const base = `site-v${current}`;
	if (!reachable.includes(base)) throw Error(`缺少基线 ${base} 或基线从 HEAD 不可达，请先核对标签`);
	if (reachable.some((tag) => compare(tag.slice(6), current) > 0)) throw Error("包版本落后于可达标签");
	return base;
}

export function renderNotes(history, repository) {
	const groups = new Map(Object.keys(sections).map((key) => [key, []]));
	// git log -z 的字段和记录均以 NUL 分隔，正文换行不会打断记录。
	const fields = history.split("\0");
	for (let i = 0; i + 2 < fields.length; i += 3) {
		const [hash, subject, body] = fields.slice(i, i + 3);
		const message = subject.replace(
			/^(?:(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D|:[\w+-]+:)\s*)+/u,
			"",
		);
		if (!/^[a-z][a-z0-9]*(?:\([^)]+\))?!?:\s+\S/.test(message)) continue;
		const footer = body.match(/^BREAKING[ -]CHANGE:[ \t]*(.+)$/im)?.[1].trim();
		const migration = /^(?:无|none|n\/a)(?:[，。,.]|$)/i.test(footer) ? "" : footer;
		// changelogen 0.6.2 只接受字母类型，单独兼容 i18n。
		const parsed = parseGitCommit(
			{ message: message.replace(/^i18n\b/, "localization"), body: "", shortHash: hash.slice(0, 7) },
			{ scopeMap: {} },
		);
		if (!parsed || /^(test|ci|release)$/.test(parsed.scope)) continue;
		const type = parsed.type === "localization" ? "i18n" : parsed.type;
		const items = groups.get(parsed.isBreaking || migration ? "breaking" : type);
		if (!items) continue;
		const link = `[${parsed.shortHash}](https://github.com/${repository}/commit/${hash})`;
		items.push(`- ${parsed.description}（${link}）${migration ? `\n  - ${migration}` : ""}`);
	}
	const notes = [];
	for (const [type, items] of groups) {
		if (items.length) notes.push(`### ${sections[type]}\n\n${items.join("\n")}`);
	}
	if (!notes.length) throw Error("范围内没有可发布的站点变更");
	return notes.join("\n\n");
}

export function prependNotes(old, tag, entry) {
	if (old.split(/\r?\n/).includes(`## ${tag}`)) throw Error("更新日志已包含目标版本");
	const start = old.search(/^## /m);
	const header = start < 0 ? old || "# 更新日志" : old.slice(0, start);
	return `${header.trimEnd()}\n\n${entry}` + (start < 0 ? "" : `\n${old.slice(start)}`);
}

async function run(mode, next, ...extra) {
	if (!["preview", "prepare"].includes(mode) || extra.length) throw Error("用法：preview 或 prepare，后接 X.Y.Z");
	const pkg = JSON.parse(readFileSync("package.json", "utf8"));
	const { paths, repository } = pkg.siteRelease;
	if (pkg.private !== true || !paths?.length) throw Error("仅适用于有明确路径配置的私有站点");
	const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
	if (git("rev-parse", "--is-shallow-repository").trim() !== "false") throw Error("请使用完整历史并同步标签");
	const head = git("rev-parse", "HEAD").trim();
	const tags = (...args) =>
		git("tag", "--list", "site-v*", ...args)
			.split(/\r?\n/)
			.filter((tag) => stable.test(tag.slice(6)));
	const base = checkVersion(pkg.version, next, tags(), tags("--merged", head));

	const range = base ? `refs/tags/${base}..${head}` : head;
	const history = git(
		"-C",
		git("rev-parse", "--show-toplevel").trim(),
		"log",
		"-z",
		"--no-merges",
		"--format=%H%x00%s%x00%b",
		range,
		"--",
		...paths,
	);
	const notes = renderNotes(history, repository);
	const tag = `site-v${next}`;
	const source = base ? `${base} →` : "首版，截至";
	const entry = `## ${tag}\n\n${repository} · ${source} [${head.slice(0, 7)}](https://github.com/${repository}/commit/${head})\n\n${notes}\n`;
	if (mode === "prepare") {
		if (git("status", "--porcelain").trim() || git("rev-parse", "HEAD").trim() !== head)
			throw Error("请先确认工作区干净且 HEAD 未变化");
		const old = existsSync("CHANGELOG.md") ? readFileSync("CHANGELOG.md", "utf8") : "";
		const changelog = prependNotes(old, tag, entry);
		const { versionBump } = await import("bumpp");
		await versionBump({
			release: next,
			files: ["package.json"],
			commit: false,
			tag: false,
			push: false,
			printCommits: false,
			ignoreScripts: true,
			confirm: false,
			interface: false,
		});
		writeFileSync("CHANGELOG.md", changelog);
	}
	process.stdout.write(entry);
}

if (pathToFileURL(process.argv[1]).href === import.meta.url) {
	run(...process.argv.slice(2)).catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
}
