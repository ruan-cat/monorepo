import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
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
