import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { relative, resolve } from "node:path";
import { describe, expect, test } from "vitest";

const EXPECTED_TARGETS: Record<string, string> = {
	"instructions/common/01-language.md": "需要中文沟通的 Agent",
	"instructions/capabilities/02-codegraph.md": "使用 CodeGraph 的编程 Agent",
	"instructions/common/03-git.md": "能执行 Git 或云端操作的 Agent",
	"instructions/capabilities/04-memorix.md": "已配置 Memorix 的 Agent",
	"instructions/common/05-engineering.md": "负责编码或排障的 Agent",
	"instructions/harnesses/06-workbuddy.md": "WorkBuddy 中文版和 WorkBuddy AI 国际版",
	"instructions/harnesses/07-codex.md": "仅 Codex 按需读取模型提示词",
	"instructions/platforms/windows.md": "仅 Windows 且使用 PowerShell",
};

type DeliveryFile = {
	relativePath: string;
	bytes: number;
	sha256: string;
	target: string;
};

type FoundFile = {
	relativePath: string;
	bytes: Buffer;
};

const skillRoot = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/init-ai-md");
const manifestPath = resolve(import.meta.dirname, "fixtures/instruction-delivery-manifest.json");

function sha256(bytes: Buffer) {
	return createHash("sha256").update(bytes).digest("hex");
}

function loadManifest(): DeliveryFile[] {
	const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as { files: DeliveryFile[] };
	return parsed.files;
}

export function collectInstructionFiles(root: string): FoundFile[] {
	const instructionsRoot = resolve(root, "instructions");
	const found: FoundFile[] = [];
	function walk(dir: string) {
		for (const name of readdirSync(dir)) {
			const absolute = resolve(dir, name);
			if (statSync(absolute).isDirectory()) {
				walk(absolute);
				continue;
			}
			found.push({
				relativePath: relative(root, absolute).replaceAll("\\", "/"),
				bytes: readFileSync(absolute),
			});
		}
	}
	walk(instructionsRoot);
	return found;
}

export const REQUIRED_INSTRUCTION_PATHS = Object.keys(EXPECTED_TARGETS);

export function validateInstructionPackage(found: FoundFile[], manifest: DeliveryFile[]): string[] {
	const errors: string[] = [];
	const seen = new Set<string>();
	const byPath = new Map<string, FoundFile>();

	for (const file of found) {
		if (seen.has(file.relativePath)) errors.push(`duplicate path: ${file.relativePath}`);
		seen.add(file.relativePath);
		byPath.set(file.relativePath, file);
		if (file.bytes.toString("utf8").trim().length === 0) errors.push(`empty content: ${file.relativePath}`);
		if (file.relativePath === "instructions/README.md" || file.relativePath.toLowerCase().endsWith("/readme.md")) {
			errors.push(`forbidden readme under instructions/: ${file.relativePath}`);
		}
	}

	for (const required of REQUIRED_INSTRUCTION_PATHS) {
		if (!manifest.some((entry) => entry.relativePath === required)) {
			errors.push(`manifest missing required: ${required}`);
		}
		if (!byPath.has(required)) errors.push(`missing required file: ${required}`);
	}

	const manifestPaths = new Set<string>();
	for (const entry of manifest) {
		if (manifestPaths.has(entry.relativePath)) errors.push(`duplicate manifest path: ${entry.relativePath}`);
		manifestPaths.add(entry.relativePath);
		if (EXPECTED_TARGETS[entry.relativePath] !== entry.target) {
			errors.push(`wrong target: ${entry.relativePath}`);
		}
		const file = byPath.get(entry.relativePath);
		if (!file) continue;
		if (file.bytes.toString("utf8").trim().length === 0) continue;
		if (file.bytes.length !== entry.bytes) errors.push(`byte drift: ${entry.relativePath}`);
		if (sha256(file.bytes) !== entry.sha256) errors.push(`sha256 drift: ${entry.relativePath}`);
	}

	for (const file of found) {
		if (!manifestPaths.has(file.relativePath)) errors.push(`extra file: ${file.relativePath}`);
	}

	return errors;
}

function copySkill(prefix: string) {
	const dir = mkdtempSync(resolve(tmpdir(), prefix));
	cpSync(skillRoot, dir, { recursive: true });
	return dir;
}

describe("init-ai-md instruction delivery package", () => {
	test("refresh rebuilds a stale reading page once, without changing any source", () => {
		const repo = mkdtempSync(resolve(tmpdir(), "overview-"));
		try {
			const skill = resolve(repo, "ai-plugins/common-tools/skills/init-ai-md");
			cpSync(skillRoot, skill, { recursive: true });
			mkdirSync(resolve(repo, "docs"));
			const page = resolve(repo, "docs/global-ai-instructions.md");
			writeFileSync(page, "# 全局指令全文（只读汇总）\n旧正文");
			const run = (mode: string) =>
				execFileSync(process.execPath, [resolve(skill, "scripts/sync-instructions.mjs"), mode], { encoding: "utf8" });
			expect(run("--refresh")).toContain("已刷新");
			expect(readFileSync(page, "utf8")).toBe(run("--read"));
			const metadata = run("--read").split("\n---\n")[0];
			expect(metadata).toMatch(/^---\ngenerated: true\nowner_skill: init-ai-md\n/);
			expect(metadata).toContain(
				"generate: node ai-plugins/common-tools/skills/init-ai-md/scripts/sync-instructions.mjs --refresh",
			);
			expect(metadata).toContain("verify: pnpm exec vitest run tests/init-ai-md");
			expect(run("--refresh")).toBe("");
			expect(validateInstructionPackage(collectInstructionFiles(skill), loadManifest())).toEqual([]);
		} finally {
			rmSync(repo, { recursive: true, force: true });
		}
	});
	test("direct links and the read-only overview match the reviewed sources", () => {
		const files = JSON.parse(readFileSync(resolve(skillRoot, "distribution.json"), "utf8")) as {
			relativePath: string;
			sha256: string;
			targets: string[];
		}[];
		expect(files.map(({ relativePath, sha256 }) => ({ relativePath, sha256 }))).toEqual(
			loadManifest().map(({ relativePath, sha256 }) => ({ relativePath, sha256 })),
		);
		const overview = execFileSync(process.execPath, [resolve(skillRoot, "scripts/sync-instructions.mjs"), "--read"], {
			encoding: "utf8",
		});
		expect(overview.trim()).toBe(
			readFileSync(resolve(import.meta.dirname, "../../docs/global-ai-instructions.md"), "utf8")
				.replaceAll("\r\n", "\n")
				.trim(),
		);
	});
	test("新建单份提案也读个人补充，跨会话规划准备交接，公共正文只保留短路由", () => {
		const body = readFileSync(resolve(skillRoot, "instructions/common/05-engineering.md"), "utf8");
		const lines = body.split(/\r?\n/).filter((line) => line.includes("use-openspec"));
		expect(lines).toHaveLength(1);
		expect(lines[0]).toMatch(
			/新建.*单份提案.*use-openspec.*官方 .*openspec.*跨会话.*do-long-task.*规划.*交接.*质疑.*验收/,
		);
		expect(lines[0].length).toBeLessThanOrEqual(160);
	});
	test("日常加词优先原地处理，冲突和行为变更仍需隔离", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		const engineering = readFileSync(resolve(skillRoot, "instructions/common/05-engineering.md"), "utf8");
		expect(git).toMatch(/单文件维护.*原工作区.*豆包加词.*无需加载 .*git-worktree.*不新建工作树、本地或远端任务分支/);
		expect(git).toMatch(/只暂存本次授权.*已获当前分支提交和推送授权.*对应上游.*不得夹带/);
		expect(git).toMatch(/同文件并发修改、暂存区冲突或归属不明.*改用隔离流程.*暂停/);
		expect(git).toMatch(/其余独立写入.*改变程序行为、权限或共享指令.*隔离/);
		expect(git).not.toMatch(/即使只改一行，普通本地任务|小改动和临时插单也适用/);
		expect(engineering).toContain("日常低风险的单文件维护按 Git 规则原地完成");
	});

	test("完整发布在首推前识别回收授权，公共规则不代用户授权", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		expect(git).toMatch(
			/sk,9.*首次推送前.*release-ai-plugins.*git-worktree.*仅当用户授权.*publish --temporary.*验收后.*回读.*保留优先/,
		);
		expect(git).not.toMatch(/sk,9.*默认授权/);
	});

	test("独立写入主动隔离，复用已有任务并按交付状态回收", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		expect(git).toMatch(/独立写入任务默认自动使用独立 Git Worktree.*无需另问/);
		expect(git).toMatch(/SQL、Markdown、提示词.*零安装.*隐式安装.*不共享整棵 node_modules/);
		expect(git).toMatch(
			/已授权提交纯文档或 OpenSpec.*git-worktree.*可信 pnpm 独立工作树.*冻结锁文件.*最小门禁依赖.*禁用安装脚本.*无需再问/,
		);
		expect(git).toMatch(/复验原钩子.*禁止跳过校验或改共享钩子.*禁装.*混合代码.*非工具故障.*不自动补装/);
		expect(git).toMatch(
			/可信的 pnpm 项目.*确需安装.*Global Virtual Store.*worktree-pnpm.mjs.*仅给本次子进程.*全局 pnpm 设置不变/,
		);
		expect(git).toMatch(/只读.*处理已有改动.*不另建.*复用/);
		expect(git).toMatch(/未授权提交或整合时保留成果.*任务目录处理基线变化和冲突/);
		expect(git).toMatch(/本任务自建.*无独有数据和占用.*平台托管.*只读查漏/);
		expect(git).not.toContain("未经用户明确要求，不创建 worktree");
		const guide = readFileSync(resolve(skillRoot, "../git-worktree/references/task-worktree.md"), "utf8");
		expect(git).toMatch(
			/第一个工具调用.*git-worktree.*Skill 工具[\s\S]*task-worktree\.mjs.*禁止猜用户目录[\s\S]*STARTED.*禁止直接写主检出[\s\S]*integrate.*不自行 rebase[\s\S]*finish.*BLOCKED.*禁止绕过钩子/,
		);
		expect(git).toMatch(
			/--label.*可点击的目录[\s\S]*上述任务分支的推送授权.*publish.*未提交.*--from.*不强推.*不自动删除远端/,
		);
		expect(git).toMatch(
			/每组先提交并推送任务分支.*另获准合入.*deliver --target.*回收[\s\S]*publish --temporary.*中断保留.*目标远端/,
		);
		expect(git).toMatch(/自有未共享.*rebase.*合前合后.*无合并提交/);
		expect(git).toMatch(/检出安全移除后.*本轮自行创建.*最终 SHA 未变.*目标已完整包含.*无占用.*branch -d/);
		expect(guide).toMatch(/合前和合后.*rev-list --merges.*rev-list --merges.*输出为空/);
		expect(guide).toMatch(/登记和磁盘路径都已消失[\s\S]*仍占用[\s\S]*有 upstream 就保留/);
		expect(guide).toMatch(
			/merge-base --is-ancestor <最终SHA> refs\/heads[\s\S]*完全一致.*branch -d --.*show-ref.*禁止强删/,
		);
		expect(guide).toContain("worktree add --no-track");
		expect(guide).toContain("--no-overwrite-ignore");
		expect(guide).toContain("status --porcelain --ignored");
	});

	test("冲突处理沿用原任务，区分自动重放和人工验收", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		const guide = readFileSync(resolve(skillRoot, "../git-worktree/references/task-worktree.md"), "utf8");
		expect(git).toMatch(/prepare-replay.*原授权.*REPLAY_PENDING.*parentTask.*禁止再 start 或推送候选分支/);
		expect(git).toMatch(/review-replay.*逐项审阅.*实际验收.*refresh-replay.*重审/);
		expect(git).toMatch(/自动重放须逐笔复验.*人工整合须由脚本复核.*目标包含关系/);
		expect(guide).toMatch(
			/### 人工整合与复验[\s\S]*--candidate <C> --accept.*--validation[\s\S]*finish --task <编号> --tip <S>/,
		);
	});

	test("合入并推送时自动带上目标已有线性提交，普通任务推送不扩大范围", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		expect(git).toMatch(/合入并推送目标分支时.*已有的本地线性提交一起推送.*不因.*再次询问/);
		expect(git).toMatch(/自动给 deliver.*--include-local.*已有 SHA.*回读远端.*未提交草稿.*只推任务分支.*不扩大权限/);
	});

	test("独立任务在执行中逐组提交推送，保留用户合并决定权", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		const engineering = readFileSync(resolve(skillRoot, "instructions/common/05-engineering.md"), "utf8");
		expect(git).toMatch(/每组完成必要验证.*主动编写提交说明.*只提交本组.*publish --task.*回读远端 SHA.*下一组/);
		expect(git).toMatch(/首笔提交建立同名远端分支.*upstream.*后续逐笔快进/);
		expect(git).toMatch(/不提交或不推送.*按指定范围停止/);
		expect(git).toMatch(/明确不提交时保留草稿.*没有可用远端时仍按组本地提交，不上传/);
		expect(git).toMatch(/默认不创建 PR.*不直接推送 dev\/main.*用户决定是否合入/);
		expect(engineering).toContain("逐组推送任务分支");
		expect(git + engineering).not.toMatch(
			/没人要求就不要提交|用户未要求提交时，保留工作区改动|全部分组提交并验证后统一交付/,
		);
	});

	test("每组独立判断兼容性，交接前复核累计变化", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		expect(git).toMatch(/每组提交前由 Agent 主动判断兼容性.*不等用户提醒.*旧文档.*调用方.*权限边界.*Markdown/);
		expect(git).toMatch(/引入变化的那一笔.*type\(scope\)!:.*BREAKING CHANGE:.*迁移方法/);
		expect(git).toMatch(/证据不足先查.*提交前和推送前.*任务基线累计复核.*不擅自改写历史/);
	});

	test("Git 里程碑区分建议、授权与远端验收", () => {
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		expect(git).toMatch(/私人文档仓也适用.*零散维护不打扰.*分水岭.*不凭关键词执行/);
		expect(git).toMatch(/先讨论.*目标提交.*验收后打一个附注标签.*文件特别多且回退价值明确/);
		expect(git).toMatch(/普通提交.*不授权打标签.*同名标签.*涉及多个包、自动发布或归属不明时先问/);
		expect(git).toMatch(/确认标签方案即授权本地创建.*显式推送该标签到 origin.*无需再问/);
		expect(git).toMatch(/单包版本.*验证、提交并推送后标记最终提交.*描述型不改包版本/);
		expect(git).toMatch(/远端标签解引用.*标签内的包版本.*强移标签.*Release.*发包或部署均需另行授权/);
	});

	test("只有 Codex 收到入口，完整模板不进入常驻指令", () => {
		const files = JSON.parse(readFileSync(resolve(skillRoot, "distribution.json"), "utf8"));
		const entry = files.find(
			(file: { relativePath: string }) => file.relativePath === "instructions/harnesses/07-codex.md",
		);
		expect(entry).toMatchObject({ id: "pilot-07-codex", targets: ["codex"] });
		const overview = execFileSync(process.execPath, [resolve(skillRoot, "scripts/sync-instructions.mjs"), "--read"], {
			encoding: "utf8",
		});
		expect(overview).toContain(`07-codex.md) · codex\n`);
		expect(overview).not.toContain("START HERE FIRST");
		const route = readFileSync(resolve(skillRoot, entry.relativePath), "utf8");
		expect(route).toContain(`~/.agents/skills/init-ai-md/${entry.prompt.relativePath}`);
		expect(route).toContain("无需识别或切换模型");
		expect(route).toContain("设计 AI 团队");
		const prompt = readFileSync(resolve(skillRoot, entry.prompt.relativePath), "utf8");
		for (const field of ["JOB", "NEVER DO", "INPUT", "OUTPUT", "DONE MEANS", "STOP AND ASK ME", "START HERE FIRST"]) {
			expect(prompt).toContain(field);
		}
	});

	test("公共正文独立提供调度入口，技能描述不可见时仍有触发条件和例外", () => {
		const files = JSON.parse(readFileSync(resolve(skillRoot, "distribution.json"), "utf8"));
		const entry = files.find((file: { id: string }) => file.id === "pilot-05-engineering");
		const opening = files.find((file: { id: string }) => file.id === "pilot-01-language");
		expect(opening.targets).toEqual(entry.targets);
		const first = readFileSync(resolve(skillRoot, opening.relativePath), "utf8").split("\n## ")[0];
		expect(first).toMatch(/对表.*批量查错.*顺带问几件事.*预检.*use-other-model\/SKILL\.md/);
		expect(first).toMatch(
			/按对象和规则.*两组.*比对再判断.*互不等待.*获准.*连续派两名.*子代理.*亲自复算.*收齐.*复核.*不等用户点名/,
		);
		expect(first).toMatch(/禁派.*限额.*遗留盘点.*指定执行者.*简单任务/);
		const sections = readFileSync(resolve(skillRoot, entry.relativePath), "utf8").split("\n## ");
		const route = sections.at(-1)!;
		expect(route).toMatch(/^主动任务调度.*use-other-model/);
		expect(route).toMatch(/多项目.*独立核验.*技能迭代发布.*5 分钟/);
		expect(route).toMatch(/明确要求.*子代理.*原生/);
		expect(route).toMatch(/禁止委托.*只读盘点.*不新增/);
		expect(route).toMatch(/merged.*delivered.*清理条件未核实.*归属.*草稿.*占用.*禁止写「可清理」/);
		expect(route).toMatch(/不同编号或规则.*去掉一组.*仍能做.*分工.*同表.*同脚本.*同一条记录.*字段直接做/);
		expect(route).toMatch(/不凭线程名或旧摘要减项/);
		expect(route).toMatch(/互不依赖.*各需多步.*授权和宿主允许.*必须派两个/);
		expect(route).toMatch(/运行计算.*各项数值和异常编号.*读表不算复算.*报错换方法/);
		expect(route).toMatch(/先取证.*再等待.*输入就绪.*主代理亲自.*每项.*依赖新产物.*再查/);
		expect(route).toMatch(/技能不可用.*不自动安装.*不外发/);
		expect(route).toMatch(/复用.*证据.*即时复核/);
		expect(route).toMatch(/查第一项业务材料前.*主动读取 `use-other-model\/SKILL\.md`/);
		expect(route).toMatch(/项目指定入口.*指令文件.*解析.*宿主清单.*入口不随目录改变/);
		expect(route).toMatch(/读到「宿主原生并行」末尾/);
		expect(route).toMatch(/直接工具.*spawn_agent.*延迟清单/);
		expect(route).toMatch(/两个.*子代理.*连续调用两次.*spawn_agent/);
		expect(route).not.toMatch(/连续调用两次.*spawn_agent.*再等待/);
		expect(route).toMatch(/一个空位.*派一项.*自己做另一项/);
		expect(route).toMatch(/负责汇总.*只读.*指定目录.*子线程.*执行包.*任务消息.*EXECUTION_ONLY.*不再派单/);
		expect(route).toMatch(/指定提交.*证据来源.*同一.*SHA.*主代理/);
		expect(route).toMatch(/当前生效.*技能正文.*待审提交.*旧规则.*版本差异.*不越界/);
		expect(route).toMatch(/两个任务标识或查明限额.*再查业务.*少派说明限制/);
		expect(route).toMatch(/收齐回执.*逐项独立复核.*自己的依据.*未核验/);
		expect(route).toMatch(/零结果.*矛盾.*重查/);
		expect(route).toMatch(/还有任务运行就继续等.*收齐回执后逐项独立复核/);
		expect(route).toMatch(/限定低成本.*先核实低价.*Fast.*不能只凭速度/);
	});

	test("五端收到可独立执行的排障入口，完整方法论按需读取", () => {
		const files = JSON.parse(readFileSync(resolve(skillRoot, "distribution.json"), "utf8"));
		const entry = files.find((file: { id: string }) => file.id === "pilot-05-engineering");
		expect(entry.targets).toEqual(["zcode", "workbuddy", "workbuddy-ai", "codex", "opencode"]);
		expect(entry.prompt.relativePath).toBe("references/prompts/engineering-practices.md");
		const route = readFileSync(resolve(skillRoot, entry.relativePath), "utf8");
		expect(route).toContain(`~/.agents/skills/init-ai-md/${entry.prompt.relativePath}`);
		expect(route).toMatch(/^## 改代码$/m);
		expect(route).toMatch(/本地小错.*不读指南.*升级后异常.*框架能力争议.*复杂变通.*首次修复失败.*读不到仍/);
		expect(route).toMatch(/实际版本.*传递依赖.*对应版本.*官方.*AI 文档.*Issue.*PR.*修复版本.*禁止同时读源码/);
		expect(route).toMatch(/最小复现.*单变量.*无新证据.*停止盲改/);
		expect(route).toMatch(/先正面回答再核实.*授权内修复并复验.*只读或讨论/);
		const guide = readFileSync(resolve(skillRoot, entry.prompt.relativePath), "utf8");
		const overview = execFileSync(process.execPath, [resolve(skillRoot, "scripts/sync-instructions.mjs"), "--read"], {
			encoding: "utf8",
		});
		for (const heading of ["Karpathy 编码实践", "版本漂移与兼容性排查", "用户质疑与主动跟进"]) {
			expect(guide).toContain(`## ${heading}`);
			expect(overview).not.toContain(`## ${heading}`);
		}
	});

	test.each(["pilot-07-codex", "pilot-05-engineering"])("%s 安装副本缺少按需模板或正文被改时拒绝分发", (id) => {
		const dir = copySkill("init-ai-md-prompt-");
		try {
			const manifest = resolve(dir, "distribution.json");
			const files = JSON.parse(readFileSync(manifest, "utf8"));
			const entry = files.find((file: { id: string }) => file.id === id);
			const { prompt } = entry;
			const path = resolve(dir, prompt.relativePath);
			const read = () =>
				execFileSync(process.execPath, [resolve(dir, "scripts/sync-instructions.mjs"), "--read"], {
					stdio: "pipe",
				});
			expect(read).not.toThrow();
			delete entry.prompt;
			writeFileSync(manifest, JSON.stringify(files));
			expect(read).toThrow(/提示词路径与入口不符/);
			entry.prompt = prompt;
			writeFileSync(manifest, JSON.stringify(files));
			writeFileSync(path, "# drift");
			expect(read).toThrow(/提示词或摘要异常/);
			rmSync(path);
			expect(read).toThrow(/ENOENT/);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	test("real skill tree matches the independent manifest", () => {
		expect(validateInstructionPackage(collectInstructionFiles(skillRoot), loadManifest())).toEqual([]);
	});

	test("source copy is a candidate snapshot, not proof the installer ships instructions", () => {
		const dir = copySkill("init-ai-md-delivery-");
		try {
			expect(validateInstructionPackage(collectInstructionFiles(dir), loadManifest())).toEqual([]);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	test("isolated copy rejects drift, readme, and extra files", () => {
		const dir = copySkill("init-ai-md-negative-");
		try {
			const language = resolve(dir, "instructions/common/01-language.md");
			writeFileSync(language, `${readFileSync(language, "utf8")}\n<!-- drift -->`);
			expect(validateInstructionPackage(collectInstructionFiles(dir), loadManifest())).toContain(
				"sha256 drift: instructions/common/01-language.md",
			);

			writeFileSync(language, readFileSync(resolve(skillRoot, "instructions/common/01-language.md")));
			writeFileSync(resolve(dir, "instructions/README.md"), "# do not ship\n");
			expect(validateInstructionPackage(collectInstructionFiles(dir), loadManifest())).toContain(
				"forbidden readme under instructions/: instructions/README.md",
			);

			rmSync(resolve(dir, "instructions/README.md"));
			writeFileSync(resolve(dir, "instructions/common/notes.md"), "extra\n");
			expect(validateInstructionPackage(collectInstructionFiles(dir), loadManifest())).toContain(
				"extra file: instructions/common/notes.md",
			);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	test("manifest target and missing file are rejected without touching the skill tree", () => {
		const manifest = loadManifest();
		const found = collectInstructionFiles(skillRoot);
		const wrongTarget = manifest.map((entry) =>
			entry.relativePath.endsWith("windows.md") ? { ...entry, target: "所有平台" } : entry,
		);
		expect(validateInstructionPackage(found, wrongTarget)).toContain("wrong target: instructions/platforms/windows.md");

		const removed = found.filter((file) => file.relativePath !== "instructions/platforms/windows.md");
		expect(validateInstructionPackage(removed, manifest)).toContain(
			"missing required file: instructions/platforms/windows.md",
		);

		const misplaced = found.map((file) =>
			file.relativePath === "instructions/platforms/windows.md"
				? { ...file, relativePath: "instructions/common/windows.md" }
				: file,
		);
		const misplacedErrors = validateInstructionPackage(misplaced, manifest);
		expect(misplacedErrors).toContain("missing required file: instructions/platforms/windows.md");
		expect(misplacedErrors).toContain("extra file: instructions/common/windows.md");
	});

	test("rejects a required file missing from both the tree and the manifest", () => {
		const manifest = loadManifest().filter((entry) => !entry.relativePath.endsWith("windows.md"));
		const found = collectInstructionFiles(skillRoot).filter((file) => !file.relativePath.endsWith("windows.md"));
		const errors = validateInstructionPackage(found, manifest);
		expect(errors).toContain("manifest missing required: instructions/platforms/windows.md");
		expect(errors).toContain("missing required file: instructions/platforms/windows.md");
	});

	test("rejects whitespace rewritten to a matching digest", () => {
		const blank = Buffer.from(" \n\t");
		const found = collectInstructionFiles(skillRoot).map((file) =>
			file.relativePath.endsWith("01-language.md") ? { ...file, bytes: blank } : file,
		);
		const manifest = loadManifest().map((entry) =>
			entry.relativePath.endsWith("01-language.md") ? { ...entry, bytes: blank.length, sha256: sha256(blank) } : entry,
		);
		expect(validateInstructionPackage(found, manifest)).toContain("empty content: instructions/common/01-language.md");
	});

	test("rejects a duplicated manifest path", () => {
		const manifest = loadManifest();
		const duplicate = [...manifest, manifest[1]];
		expect(validateInstructionPackage(collectInstructionFiles(skillRoot), duplicate)).toContain(
			`duplicate manifest path: ${manifest[1].relativePath}`,
		);
	});
});
