import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

// Read only. Hints locate evidence; they never decide whether a caller is broken.
function check(ok, message) {
	if (!ok) throw Error(message);
}
function markers(message) {
	const [title, ...lines] = message.replaceAll("\r\n", "\n").trimEnd().split("\n");
	const bang = /^(?:\S+ )?[a-z][a-z0-9-]*(?:\([^()\n]+\))?!: \S/.test(title);
	const index = lines.findIndex((l) => /^BREAKING CHANGE: \S/.test(l));
	const footer =
		index > 0 &&
		lines[index - 1].trim() === "" &&
		!/^(?:<[^>]+>|TODO|TBD|\.\.\.)$/i.test(lines[index].slice(17).trim());
	return { bang, footer };
}
function validate(message, v) {
	const flags = markers(message);
	if (v.verdict === "breaking") {
		check(
			flags.bang && flags.footer,
			"不兼容提交须同时使用 type(scope)!: 或 type!: 以及空行后的 BREAKING CHANGE: 说明",
		);
		const footer = message.slice(message.indexOf("\nBREAKING CHANGE: ") + 1).split(/\r?\n(?:\r?\n|[\w-]+: )/)[0];
		check(
			v.migration?.trim() &&
				!/^(?:TODO|TBD|\.\.\.|<.*>)$/i.test(v.migration.trim()) &&
				footer.slice(17).includes(v.migration.trim()),
			"脚注缺少已核对的迁移说明",
		);
	} else {
		check(v.verdict === "compatible", "证据不足，请先查旧契约、调用方与验证结果");
		check(
			!v.migration &&
				!message.split("\n", 1)[0].split(": ", 1)[0].includes("!") &&
				!/^BREAKING[ -]CHANGE\s*:/im.test(message),
			"兼容提交不能包含破坏性标记",
		);
	}
	return flags;
}
function risks(raw) {
	if (!raw) return [];
	const cut = raw.indexOf("\0\0");
	check(cut >= 0, "无法分离路径与补丁");
	const files = raw.slice(0, cut).split("\0");
	const patches = raw
		.slice(cut + 2)
		.split(/^diff --git /m)
		.slice(1);
	check(files.length === patches.length * 2, "补丁与路径不一致，请检查冲突");
	const result = [];
	for (const [i, patch] of patches.entries()) {
		const path = files[2 * i + 1],
			status = files[2 * i].split(" ").at(-1);
		const signals = new Set();
		if (status === "D" || status === "T") signals.add("removed-or-replaced");
		if (/^(?:Binary files|GIT binary patch)/m.test(patch)) signals.add("binary");
		const changes = patch
			.slice(patch.indexOf("\n@@ "))
			.split("\n")
			.filter((s) => /^[-+]/.test(s));
		const text = changes.join("\n");
		if (
			/^-[ \t]*(?:export\b|public\b|def |pub |func |class |function |interface |type |module\.exports|exports\.)/m.test(
				text,
			)
		)
			signals.add("public-surface");
		if (/--[a-z][\w-]+|\.option\(|\.command\(/i.test(text)) signals.add("cli");
		if (
			/(?:^|\/)(?:package\.json|[^/]*config[^/]*|[^/]+\.(?:ya?ml|toml|ini|json))$/i.test(path) &&
			changes.some((s) => s.startsWith("-"))
		)
			signals.add("configuration");
		if (
			/["'](?:engines|peerDependencies|exports|bin|packageManager)["']\s*:|\.nvmrc$|\.node-version$/m.test(
				text + "\n" + path,
			)
		)
			signals.add("runtime-or-exports");
		if (/\b(?:ALTER\s+TABLE|DROP\s+(?:TABLE|COLUMN)|RENAME\s+COLUMN|NOT NULL|schema|response|cacheKey)\b/i.test(text))
			signals.add("data-contract");
		if (/(?:^|\/)(?:SKILL|AGENTS|CLAUDE|GEMINI)\.md$|(?:^|\/)(?:instructions|prompts)\/|\.prompt\.md$/i.test(path))
			signals.add("agent-contract");
		if (
			/默认|不再|只读|必须|禁止|自动|授权|主动推送|\b(?:default|permission|deprecated|required|readonly)\b/i.test(text)
		)
			signals.add("behavior");
		if (signals.size) result.push({ path, signals: [...signals] });
	}
	return result;
}
function main() {
	const { values: v } = parseArgs({
		options: {
			...Object.fromEntries(
				["target", "base", "tip", "commit", "message", "verdict", "reason", "migration", "expect-head"].map((k) => [
					k,
					{ type: "string" },
				]),
			),
			staged: { type: "boolean" },
			stdin: { type: "boolean" },
		},
	});
	const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
	Object.assign(env, { GIT_NO_REPLACE_OBJECTS: "1", GIT_NO_LAZY_FETCH: "1" });
	function git(...args) {
		try {
			return execFileSync("git", ["--no-pager", "--no-optional-locks", "-c", "core.fsmonitor=false", ...args], {
				cwd: v.target,
				env,
				encoding: "utf8",
				maxBuffer: 32 * 1024 * 1024,
				stdio: "pipe",
			});
		} catch {
			throw Error("Git 读取失败，检查仓库、提交范围或补丁大小。不得据此判为兼容");
		}
	}
	const sha = (id) => /^(?:[a-f\d]{40}|[a-f\d]{64})$/.test(id);
	check(
		[v.staged, v.base, v.commit, v.message, v.stdin].filter((value) => value !== undefined).length === 1,
		"选择 --staged、--base 与 --tip、--message、--stdin 或 --commit 之一",
	);
	check(!v.tip || v.base, "--tip 只用于累计复核");
	check(!v["expect-head"] || v.staged, "--expect-head 只用于暂存检查");
	if (v.message || v.commit || v.stdin) {
		check(v.reason?.trim() && !/^(?:unknown|todo|tbd|未知|待定)$/i.test(v.reason.trim()), "需说明兼容判断依据");
		if (v.commit) check(v.target && sha(v.commit), "必须指定目标及完整提交 SHA");
		if (v.stdin) check(!process.stdin.isTTY, "--stdin 需要管道输入");
		const msg = v.commit ? git("show", "-s", "--format=%B", v.commit) : readFileSync(v.stdin ? 0 : v.message, "utf8");
		check(msg.trim(), "提交说明为空");
		return { status: "CHECKED", verdict: v.verdict, ...validate(msg, v) };
	}
	check(v.target && !v.verdict && !v.reason && !v.migration, "扫描只提供线索，使用 --target 指定项目");
	const diff = (...range) =>
		risks(
			git(
				"diff",
				"--no-ext-diff",
				"--no-textconv",
				"--no-color",
				"--no-renames",
				"--raw",
				"-z",
				"-p",
				"-U0",
				...range,
				"--",
			),
		);
	if (v.staged) {
		check(!git("ls-files", "--unmerged"), "先处理索引冲突");
		const head = git("status", "--porcelain=v2", "--branch", "-uno").split("\n")[0].slice(13).trim();
		check(sha(head) || head === "(initial)", "无法识别 HEAD");
		if (v["expect-head"]) check(v["expect-head"] === (head === "(initial)" ? "unborn" : head), "HEAD 已变化");
		return { status: "REVIEW", head, hints: diff("--cached") };
	}
	check(sha(v.base) && sha(v.tip), "累计复核需要两个完整 SHA");
	git("merge-base", "--is-ancestor", v.base, v.tip);
	const log = git("log", "--reverse", "--format=%H%x00%B%x00", v.base + ".." + v.tip, "--")
		.trimEnd()
		.split("\0");
	const commits = [];
	for (let i = 0; i + 1 < log.length; i += 2) commits.push({ sha: log[i].trim(), ...markers(log[i + 1]) });
	return { status: "REVIEW", base: v.base, tip: v.tip, hints: diff(v.base, v.tip), commits };
}
try {
	console.log(JSON.stringify(main()));
} catch (e) {
	console.error(e.message);
	process.exitCode = 1;
}
