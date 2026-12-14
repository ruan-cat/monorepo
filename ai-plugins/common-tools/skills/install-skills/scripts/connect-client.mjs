import {
	copyFileSync,
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	realpathSync,
	renameSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { optionalClients } from "../../init-ai-md/scripts/optional-clients.mjs";

const home = homedir(),
	skills = resolve(home, ".agents/skills");
const read = (p) => readFileSync(p, "utf8");
function check(ok, message) {
	if (!ok) throw new Error(message);
}
function run(exe, args) {
	const r = spawnSync(exe, args, {
		encoding: "utf8",
		windowsHide: true,
		timeout: 45000,
		env: { ...process.env, MAGPIE_NO_ACCOUNTS: "1", MAGPIE_NO_KEYCHAIN: "1" },
	});
	check(r.status === 0, "执行失败 " + args.at(-1));
	return r.stdout;
}
function main() {
	const [mode, ...names] = process.argv.slice(2);
	check(
		process.platform === "win32" &&
			["--plan", "--connect"].includes(mode) &&
			names.length &&
			names.every((n) => Object.hasOwn(optionalClients, n)),
		"用 --plan 或 --connect 指定 minimax-code、kimi。未知客户端须先适配",
	);
	check(
		realpathSync(import.meta.dirname) === realpathSync(resolve(skills, "install-skills/scripts")),
		"请从已安装的 install-skills 执行",
	);
	check(
		!process.env.KIMI_CODE_HOME && !process.env.MINIMAX_DATA_DIR && !process.env.XDG_CONFIG_HOME,
		"检测到目录覆盖，请先核对实际配置",
	);
	const sync = resolve(skills, "init-ai-md/scripts/sync-instructions.mjs");
	const verify = () => run(process.execPath, [sync, "--check"]);
	const path = realpathSync(resolve(home, ".config/magpie/library.json"));
	const initial = read(path),
		lib = JSON.parse(initial),
		ins = lib.instructions;
	console.log(verify().trim());
	const old = [...ins.agents];
	const added = [],
		links = [];
	const entries = readdirSync(skills, { withFileTypes: true }).filter(
		(d) => d.isDirectory() && !d.name.startsWith(".") && existsSync(resolve(skills, d.name, "SKILL.md")),
	);
	check(entries.length > 0, "全局技能目录为空");
	for (const name of new Set(names)) {
		const client = optionalClients[name],
			file = resolve(home, client.path),
			dir = dirname(file);
		check(realpathSync(dir) === dir, "目录重定向，需确认实际位置 " + dir);
		if (name === "minimax-code")
			check(existsSync(resolve(dir, "config.yaml")), "缺少 MiniMax Code 产品配置，先核实安装位置");
		if (!old.includes(name)) {
			check(!lstatSync(file, { throwIfNoEntry: false }), "已有独立指令，请先合并核对 " + file);
			for (const id of client.rules) {
				const set = ins.sets.find((s) => s.id === id);
				check(set?.on && set.picked && !set.agents.includes(name), "分配不一致 " + id);
				set.agents.push(name);
			}
			ins.agents.push(name);
			added.push(name);
		}
		if (client.skills === "junctions") {
			const folder = resolve(dir, "skills");
			if (existsSync(folder)) check(realpathSync(folder) === folder, "技能目录另有映射");
			for (const { name: slug } of entries) {
				const src = resolve(skills, slug),
					dst = resolve(folder, slug);
				if (lstatSync(dst, { throwIfNoEntry: false }))
					check(realpathSync(dst) === realpathSync(src), "保留同名自定义技能，暂停接入 " + slug);
				else links.push({ src, dst });
			}
		}
		console.log(name, client.rules.length, "份指令", client.skills, entries.length, "份技能");
	}
	console.log("新增客户端", added.join(",") || "无", "待补链接", links.length);
	if (mode === "--plan" || (!added.length && !links.length)) return;
	const system = resolve(process.env.SystemRoot, "System32");
	check(
		!/magpie\.exe/i.test(run(resolve(system, "tasklist.exe"), ["/FI", "IMAGENAME eq magpie.exe", "/FO", "CSV"])),
		"请退出 Magpie 后接入",
	);
	if (added.length) {
		const exe =
			process.env.MAGPIE_EXE ||
			run(resolve(system, "reg.exe"), [
				"query",
				"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\magpie.exe",
				"/ve",
			]).match(/REG_SZ\s+"?([^"\r\n]+?\.exe)"?\s*$/im)?.[1];
		check(
			exe && /^[A-Za-z]:[\\/].*[\\/]magpie\.exe$/i.test(exe) && /0\.1\.6374\b/.test(run(exe, ["--version"])),
			"需要先验证 Magpie 版本和路径",
		);
		const paths = {
			codex: ".codex/AGENTS.md",
			zcode: ".zcode/AGENTS.md",
			opencode: ".config/opencode/AGENTS.md",
			workbuddy: ".workbuddy/app/app-config.json",
			"workbuddy-ai": ".workbuddy-ai/app/app-config.json",
		};
		const backup = mkdtempSync(resolve(process.env.LOCALAPPDATA, "MagpiePilotBackup-"));
		console.log("接入前备份", backup);
		const watched = old.map((a) => ({
			file: resolve(home, paths[a] ?? optionalClients[a].path),
			copy: resolve(backup, a + ".before"),
		}));
		for (const item of watched) copyFileSync(item.file, item.copy);
		copyFileSync(path, resolve(backup, "library.before"));
		writeFileSync(resolve(backup, "new-targets.json"), JSON.stringify(added));
		const same = () => watched.every(({ file, copy }) => readFileSync(file).equals(readFileSync(copy)));
		const tmp = path + "." + process.pid + ".tmp";
		writeFileSync(tmp, JSON.stringify(lib, null, 2) + "\n", { flag: "wx" });
		check(
			same() && read(path) === initial && added.every((n) => !existsSync(resolve(home, optionalClients[n].path))),
			"预检后文件发生变化，停止",
		);
		renameSync(tmp, path);
		run(exe, ["library", "sync"]);
		check(same(), "原有客户端文件发生变化，请对照备份");
		console.log(verify().trim());
	}
	for (const { src, dst } of links) {
		mkdirSync(dirname(dst), { recursive: true });
		symlinkSync(src, dst, "junction");
		check(realpathSync(src) === realpathSync(dst), "链接验证失败 " + dst);
	}
}
try {
	main();
} catch (e) {
	console.error(e instanceof SyntaxError ? "资料库解析失败" : e.message);
	process.exitCode = 1;
}
