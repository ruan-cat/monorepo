import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
	new URL("../../ai-plugins/common-tools/skills/use-pnpm/scripts/inspect-context.mjs", import.meta.url),
);

function fixture(t) {
	const root = realpathSync(mkdtempSync(join(tmpdir(), "use pnpm ")));
	t.after(() => rmSync(root, { recursive: true }));
	const cwd = join(root, "repo", "packages", "child");
	mkdirSync(cwd, { recursive: true });
	return { root, cwd };
}

test("lists nested workspace markers and both pin fields, including ancestors above the workspace", (t) => {
	const { root, cwd } = fixture(t);
	const rootManifest = join(root, "package.json");
	const repoManifest = join(root, "repo", "package.json");
	const childManifest = join(cwd, "package.json");
	const childContents = JSON.stringify({ name: "child", scripts: { build: "exit 13" } });
	writeFileSync(rootManifest, JSON.stringify({ packageManager: "pnpm@10.0.0" }));
	writeFileSync(
		repoManifest,
		"\uFEFF" +
			JSON.stringify({
				packageManager: "pnpm@12.3.0",
				devEngines: { packageManager: { name: "pnpm", version: "12.3.0" } },
			}),
	);
	writeFileSync(childManifest, childContents);
	const workspaceFiles = [join(cwd, "pnpm-workspace.yaml"), join(root, "repo", "pnpm-workspace.yaml")];
	for (const file of workspaceFiles) {
		writeFileSync(file, "");
	}
	const run = spawnSync(process.execPath, [script, cwd], { cwd: root, encoding: "utf8" });
	const report = JSON.parse(run.stdout);
	assert.equal(report.workingDirectory, cwd);
	assert.deepEqual(report.workspaceFiles.slice(0, 2), workspaceFiles);
	assert.deepEqual(report.declarations.slice(0, 2), [
		{
			path: repoManifest,
			packageManager: "pnpm@12.3.0",
			devEnginesPackageManager: { name: "pnpm", version: "12.3.0" },
		},
		{ path: rootManifest, packageManager: "pnpm@10.0.0" },
	]);
	assert.deepEqual(
		report.issues.filter(({ path }) => path.startsWith(root)),
		[],
	);
	assert.equal(readFileSync(childManifest, "utf8"), childContents);
});

test("reports unreadable evidence and still inventories valid higher ancestors", (t) => {
	const { root, cwd } = fixture(t);
	const invalidManifest = join(cwd, "package.json");
	const rootManifest = join(root, "package.json");
	writeFileSync(invalidManifest, '{"packageManager":');
	writeFileSync(rootManifest, JSON.stringify({ devEngines: { packageManager: { name: "pnpm", version: "11.x" } } }));
	const run = spawnSync(process.execPath, [script, cwd], { cwd: root, encoding: "utf8" });
	assert.equal(run.status, 1, run.stderr);
	const report = JSON.parse(run.stdout);
	assert.deepEqual(report.issues[0], { path: invalidManifest, code: "INVALID_JSON" });
	assert.deepEqual(report.declarations[0], {
		path: rootManifest,
		devEnginesPackageManager: { name: "pnpm", version: "11.x" },
	});
});

test("rejects ambiguous or absent working directories", (t) => {
	const { root } = fixture(t);
	for (const args of [[], ["repo"], [join(root, "missing")]]) {
		const run = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: "utf8" });
		assert.equal(run.status, 2, run.stderr);
		assert.equal(run.stdout, "");
	}
});
