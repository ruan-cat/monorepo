import { readFileSync, readdirSync, realpathSync, writeFileSync, renameSync, copyFileSync, constants } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { sameOutside } from "./compare-outside.mjs";
import { optionalClients } from "./optional-clients.mjs";

const root = resolve(import.meta.dirname, "..");
const home = homedir();
const read = (path) => readFileSync(path, "utf8");
const normalize = (text) => text.replaceAll("\r\n", "\n").trim();
const files = JSON.parse(read(resolve(root, "distribution.json")));
const paths = {
	codex: ".codex/AGENTS.md",
	opencode: ".config/opencode/AGENTS.md",
	zcode: ".zcode/AGENTS.md",
	workbuddy: ".workbuddy/app/app-config.json",
	"workbuddy-ai": ".workbuddy-ai/app/app-config.json",
};
const agents = Object.keys(paths);
function loadClients() {
	const active = JSON.parse(read(resolve(home, ".config/magpie/library.json"))).instructions.agents;
	for (const [id, client] of Object.entries(optionalClients)) {
		if (!active.includes(id)) continue;
		paths[id] = client.path;
		agents.push(id);
		for (const f of files) if (client.rules.includes(f.id)) f.targets.push(id);
	}
}
function requireTrue(ok, message) {
	if (!ok) throw new Error(message);
}
function same(a, b) {
	return Array.isArray(a) && isDeepStrictEqual([...a].sort(), [...b].sort());
}
function source() {
	const ids = new Set(),
		names = new Set();
	const base = realpathSync(resolve(root, "instructions")) + sep;
	for (const f of files) {
		const path = resolve(root, f.relativePath);
		requireTrue(
			/^instructions\/[\w-]+\/[\w-]+\.md$/.test(f.relativePath) &&
				!/\/readme\.md$/i.test(f.relativePath) &&
				realpathSync(path).startsWith(base) &&
				f.id &&
				!ids.has(f.id) &&
				!names.has(f.relativePath),
			"指令路径或 ID 异常 " + f.relativePath,
		);
		ids.add(f.id);
		names.add(f.relativePath);
		requireTrue(
			f.targets.length && f.targets.every((a) => agents.includes(a)) && new Set(f.targets).size === f.targets.length,
			"目标异常 " + f.id,
		);
		const data = readFileSync(path);
		f.body = normalize(data.toString());
		requireTrue(
			f.body && !f.body.includes("<!-- magpie:") && createHash("sha256").update(data).digest("hex") === f.sha256,
			"正文或摘要异常 " + f.relativePath,
		);
		if (f.prompt || f.body.includes("~/.agents/skills/init-ai-md/references/prompts/")) {
			const { relativePath, sha256 } = f.prompt ?? {};
			requireTrue(
				/^references\/prompts\/[\w-]+\.md$/.test(relativePath) &&
					f.body.includes(`\`~/.agents/skills/init-ai-md/${relativePath}\``) &&
					realpathSync(resolve(root, relativePath)).startsWith(realpathSync(root) + sep),
				"提示词路径与入口不符 " + f.id,
			);
			const prompt = readFileSync(resolve(root, relativePath));
			requireTrue(
				normalize(prompt.toString()) && createHash("sha256").update(prompt).digest("hex") === sha256,
				"提示词或摘要异常 " + relativePath,
			);
		}
	}
	for (const file of readdirSync(base, { recursive: true, withFileTypes: true })) {
		const name = "instructions/" + resolve(file.parentPath, file.name).slice(base.length).replaceAll(sep, "/");
		requireTrue(!file.isSymbolicLink() && (file.isDirectory() || names.has(name)), "未登记或链接文件 " + name);
	}
}
function inspect(link = false) {
	const path = realpathSync(resolve(home, ".config/magpie/library.json"));
	const original = read(path);
	const lib = JSON.parse(original);
	const ins = lib.instructions;
	requireTrue(
		ins.each &&
			ins.noMemory &&
			same(ins.agents, agents) &&
			!Object.keys(lib.mcp ?? {}).length &&
			!Object.keys(lib.skills ?? {}).length &&
			Object.keys(lib.applied ?? {}).every(
				(a) =>
					agents.includes(a) && Object.keys(lib.applied[a]).every((k) => ["instructions", "instrHash"].includes(k)),
			),
		"资料库超出已适配的纯指令范围",
	);
	const sets = ins.sets.filter((s) => s.id !== "default");
	requireTrue(!ins.sets.some((s) => s.id === "default" && (s.file || s.agents?.length)), "存在其他默认分配");
	if (link) {
		const running = spawnSync("tasklist.exe", ["/FI", "IMAGENAME eq magpie.exe", "/FO", "CSV"], {
			encoding: "utf8",
			timeout: 5000,
			windowsHide: true,
		});
		requireTrue(running.status === 0 && !/magpie\.exe/i.test(running.stdout), "修改关联前请退出 Magpie");
		requireTrue(
			ins.sets[0]?.id === "default" &&
				sets.length === ins.sets.length - 1 &&
				new Set(sets.map((s) => s.id)).size === sets.length &&
				sets.every((s) => s.on && s.picked && s.file && files.some((f) => f.id === s.id && same(s.agents, f.targets))),
			"拒绝删除、启用或改变已有目标范围",
		);
		const next = files.map((f) => {
			const previous = sets.find((s) => s.id === f.id);
			const file = resolve(root, f.relativePath);
			if (previous) {
				requireTrue(resolve(previous.file).startsWith(resolve(root, "instructions") + sep), "拒绝接管外部指令");
				return { ...previous, file };
			}
			return { id: f.id, name: f.id, file, on: true, picked: true, agents: f.targets };
		});
		if (!isDeepStrictEqual(sets, next)) {
			ins.sets = [ins.sets[0], ...next];
			const backup = path + "." + Date.now() + ".bak";
			copyFileSync(path, backup, constants.COPYFILE_EXCL);
			const tmp = backup + ".tmp";
			writeFileSync(tmp, JSON.stringify(lib, null, 2) + "\n", { flag: "wx" });
			requireTrue(read(path) === original && read(backup) === original, "资料库发生变化，停止替换");
			renameSync(tmp, path);
			console.log("已更新直连，备份 " + backup);
			return inspect();
		}
	}
	for (const [index, f] of files.entries()) {
		const s = sets[index];
		requireTrue(
			s?.id === f.id &&
				s.on &&
				s.picked &&
				same(s.agents, f.targets) &&
				realpathSync(s.file) === realpathSync(resolve(root, f.relativePath)),
			"请核对直连关联、顺序及目标 " + f.id + " " + f.relativePath,
		);
	}
	requireTrue(sets.length === files.length, "存在额外关联");
	const outside = {},
		dirty = [];
	for (const a of agents) {
		const expected = files
			.filter((f) => f.targets.includes(a))
			.map((f) => f.body)
			.join("\n\n");
		const raw = read(resolve(home, paths[a]));
		const json = a.startsWith("workbuddy") ? JSON.parse(raw) : null;
		const text = json ? json.personalization.customPrompt : raw;
		const block = /<!-- magpie:begin · written by magpie from its Library -->([\s\S]*?)<!-- magpie:end -->/;
		const match = text.match(block);
		requireTrue(
			expected &&
				match &&
				text.split("<!-- magpie:begin").length === 2 &&
				text.split("<!-- magpie:end -->").length === 2,
			"受管区异常 " + a,
		);
		if (json) delete json.personalization.customPrompt;
		outside[a] = {
			prefix: text.slice(0, match.index),
			suffix: text.slice(match.index + match[0].length),
			config: json,
		};
		if (normalize(match[1]) !== expected) dirty.push(a);
	}
	return { outside, dirty };
}
function magpieExecutable() {
	if (process.env.MAGPIE_EXE) return process.env.MAGPIE_EXE;
	const registry = spawnSync(
		resolve(process.env.SystemRoot, "System32/reg.exe"),
		["query", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\magpie.exe", "/ve"],
		{ encoding: "utf8", windowsHide: true, timeout: 5000 },
	);
	return registry.stdout?.match(/REG_SZ\s+"?([^"\r\n]+?\.exe)"?\s*$/im)?.[1];
}

function main() {
	const mode = process.argv[2];
	requireTrue(
		process.argv.length === 3 && ["--read", "--refresh", "--check", "--sync", "--link"].includes(mode),
		"参数为 --read、--refresh、--check、--link 或 --sync",
	);
	source();
	if (mode === "--read" || mode === "--refresh") {
		const title = "# 全局指令全文（只读汇总）";
		const marker = "---\ngenerated: true\nowner_skill: init-ai-md\n";
		const metadata =
			marker +
			`description: 按客户端分配顺序汇总公共指令，仅供阅读，Magpie 直接关联安装后的各份源文件。
editing: 人和 Agent 请勿直接编辑此页，重新生成会覆盖手工修改。
skill_entry: ai-plugins/common-tools/skills/init-ai-md/SKILL.md
maintenance: ai-plugins/common-tools/skills/init-ai-md/references/global.md
source: ai-plugins/common-tools/skills/init-ai-md/instructions/
manifest: ai-plugins/common-tools/skills/init-ai-md/distribution.json
working_directory: monorepo 仓库根目录
generate: node ai-plugins/common-tools/skills/init-ai-md/scripts/sync-instructions.mjs --refresh
verify: pnpm exec vitest run tests/init-ai-md
distribution_skill: install-skills
optional_clients: ai-plugins/common-tools/skills/init-ai-md/scripts/optional-clients.mjs
---`;
		const overview =
			[
				metadata,
				title,
				"此页由脚本生成，请勿直接编辑。要调整规则，请用 [init-ai-md](../ai-plugins/common-tools/skills/init-ai-md/SKILL.md) 修改下方对应的源文件，再按[维护流程](../ai-plugins/common-tools/skills/init-ai-md/references/global.md)重新生成。Magpie 直接关联各份指令，不读取本页。",
				...files.map(
					(f) =>
						"来源 [" +
						f.relativePath +
						"](../ai-plugins/common-tools/skills/init-ai-md/" +
						f.relativePath +
						") · " +
						f.targets.join("、") +
						Object.entries(optionalClients)
							.filter(([, client]) => client.rules.includes(f.id))
							.map(([id]) => "、" + id + "（接入后）")
							.join("") +
						"\n\n" +
						f.body,
				),
			].join("\n\n") + "\n";
		if (mode === "--read") return process.stdout.write(overview);
		const repo = resolve(root, "../../../..");
		requireTrue(
			root === resolve(repo, "ai-plugins/common-tools/skills/init-ai-md") &&
				realpathSync(resolve(repo, "docs")) === resolve(realpathSync(repo), "docs"),
			"仅可在 monorepo 源仓刷新全文页",
		);
		const target = resolve(repo, "docs/global-ai-instructions.md");
		let old = "";
		try {
			old = read(target);
		} catch (error) {
			if (error.code !== "ENOENT") throw error;
		}
		if (old === overview) return;
		const previous = old.replaceAll("\r\n", "\n");
		requireTrue(!old || previous.startsWith(marker) || previous.startsWith(title), "已有文件不是生成页，拒绝覆盖");
		const tmp = target + "." + process.pid + ".tmp";
		writeFileSync(tmp, overview, { flag: "wx" });
		renameSync(tmp, target);
		console.log("已刷新 docs/global-ai-instructions.md");
		return;
	}
	if (mode === "--link" || mode === "--sync")
		requireTrue(
			process.platform === "win32" && realpathSync(root) === realpathSync(resolve(home, ".agents/skills/init-ai-md")),
			"只允许在 Windows 全局安装副本执行同步",
		);
	loadClients();
	const before = inspect(mode === "--link");
	if (!before.dirty.length) {
		console.log(files.length + " 份直连，" + agents.length + " 个目标一致，无需写入");
		return;
	}
	console.log("待更新 " + before.dirty.join(", "));
	if (mode !== "--sync") {
		process.exitCode = 2;
		return;
	}
	const exe = magpieExecutable();
	requireTrue(exe && /^[A-Za-z]:[\\/].*[\\/]magpie\.exe$/i.test(exe), "请设置 MAGPIE_EXE 为 Magpie 的绝对路径");
	const result = spawnSync(exe, ["library", "sync"], {
		timeout: 30000,
		windowsHide: true,
		env: { ...process.env, MAGPIE_NO_ACCOUNTS: "1", MAGPIE_NO_KEYCHAIN: "1" },
	});
	const after = inspect();
	for (const a of agents) {
		requireTrue(sameOutside(before.outside[a], after.outside[a]), a + " 受管区外发生变化，请对照备份");
		if (!isDeepStrictEqual(before.outside[a], after.outside[a])) console.log(a + " 受管区前减少一个分隔换行");
	}
	requireTrue(result.status === 0 && !after.dirty.length, "同步未通过，请核查资料库和目标 " + after.dirty.join(", "));
	console.log(agents.length + " 个目标已核验，手写正文和其他配置未变");
}
try {
	main();
} catch (error) {
	console.error(error instanceof SyntaxError ? "JSON 解析失败，请检查配置" : error.message);
	process.exitCode = 1;
}
