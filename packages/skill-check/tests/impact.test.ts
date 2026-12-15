import { expect, test } from "vitest";
import type { DependencyEdge } from "../src/dependencies.ts";
import { registryPath, type Snapshot } from "../src/discover.ts";
import { dependencyImpacts } from "../src/impact.ts";
import { checkSnapshot } from "../src/index.ts";

function edge(from: string, to: string): DependencyEdge {
	return { from, to, kind: "required", path: `${from}/SKILL.md`, line: 6, target: to };
}

test("旧边定位已删除提供方的调用链，按历史配对找到改名后的调用方", () => {
	const history = {
		previous: new Map([
			["client", "old-client"],
			["entry", "entry"],
		]),
		changes: new Map([
			["client", ["ownership"]],
			["entry", []],
		]),
	};
	const before = [edge("old-client", "deleted"), edge("entry", "old-client")];
	const impacts = dependencyImpacts(history, ["entry", "old-client", "deleted"], before, []);
	expect(impacts).toEqual([
		{ path: "client", sources: [{ ...before[0], snapshot: "baseline" }] },
		{ path: "entry", sources: [{ ...before[1], snapshot: "baseline" }] },
	]);
});

test("实现变化沿两版引用传播，环内只复核一次，无关技能不受影响", () => {
	const roots = ["origin", "client", "entry", "unrelated"];
	const history = {
		previous: new Map(roots.map((path) => [path, path])),
		changes: new Map(roots.map((path) => [path, path === "origin" ? ["implementation"] : []])),
	};
	const before = [edge("client", "origin"), edge("origin", "entry")];
	const current = [...before, edge("entry", "client")];
	const impacts = dependencyImpacts(history, roots, before, current);
	expect(impacts).toEqual([
		{ path: "client", sources: [{ ...current[0], snapshot: "current" }] },
		{ path: "entry", sources: [{ ...current[2], snapshot: "current" }] },
	]);
	expect(dependencyImpacts(history, roots, before.reverse(), current.reverse())).toEqual(impacts);
	expect(history.changes.get("entry")).toEqual([]);
});

test("新提供方与改名提供方同时触发复核，保留多条来源和旧名证据", () => {
	const history = {
		previous: new Map([
			["renamed", "prior"],
			["client", "client"],
		]),
		changes: new Map([
			["renamed", ["ownership"]],
			["added", ["new"]],
			["client", ["implementation"]],
		]),
	};
	const before = [edge("client", "prior")];
	const current = [edge("client", "renamed"), edge("client", "added")];
	const impacts = dependencyImpacts(history, ["prior", "client"], before, current);
	expect(impacts.map(({ path }) => path)).toEqual(["client"]);
	expect(impacts[0].sources).toEqual(
		expect.arrayContaining([
			{ ...before[0], snapshot: "baseline" },
			...current.map((source) => ({ ...source, snapshot: "current" })),
		]),
	);
	expect(dependencyImpacts(history, ["prior", "client"], before, current.reverse())).toEqual(impacts);
});

const root = "ai-plugins/common-tools/skills";

function fixture(provider: string, required = "provider") {
	const files: Snapshot = new Map();
	const skills = Object.entries({ [provider]: "", client: required, entry: "client", unrelated: "" }).map(
		([name, dependency]) => {
			const entry = `${root}/${name}/SKILL.md`;
			const declaration = dependency ? `\n  dependencies: ${dependency}` : "";
			files.set(
				entry,
				Buffer.from(`---\nname: ${name}\ndescription: Example\nmetadata:\n  version: "1.0.0"${declaration}\n---\n`),
			);
			return { name, entry };
		},
	);
	files.set(registryPath, Buffer.from(JSON.stringify({ schemaVersion: "1", roots: [root], skills })));
	return files;
}

test("整款改名时重查直接和间接调用方，修复后的旧边不会触发错误", () => {
	const baseline = fixture("provider");
	const broken = checkSnapshot(fixture("renamed"), baseline, undefined, undefined, true);
	expect(broken.exitCode).toBe(1);
	expect(broken.skills.find((skill) => skill.path === `${root}/renamed`)?.previous).toBe(`${root}/provider`);
	expect(broken.impacts.map(({ path }) => path)).toEqual([`${root}/client`, `${root}/entry`]);
	expect(broken.skills.filter((skill) => skill.skipped).map(({ path }) => path)).toEqual([`${root}/unrelated`]);
	const fixed = checkSnapshot(fixture("renamed", "renamed"), baseline, undefined, undefined, true);
	expect(fixed.exitCode).toBe(0);
	expect(fixed.impacts[0].sources).toContainEqual(
		expect.objectContaining({ snapshot: "baseline", target: "provider" }),
	);
});

test("单改清单时重新核对归属，基线损坏不掩盖当前错误", () => {
	const baseline = fixture("provider");
	const current = new Map(baseline);
	current.set(registryPath, Buffer.from(`${baseline.get(registryPath)}\n`));
	const report = checkSnapshot(current, baseline, undefined, undefined, true);
	expect(report.exitCode).toBe(0);
	expect(report.skills.every(({ skipped, changes }) => !skipped && !changes.length)).toBe(true);
	baseline.set(registryPath, Buffer.from("{"));
	const incomplete = checkSnapshot(fixture("renamed"), baseline, undefined, undefined, true);
	expect(incomplete.exitCode).toBe(2);
	expect(incomplete.findings).toContainEqual(
		expect.objectContaining({ code: "baseline-invalid-registry", severity: "incomplete" }),
	);
	expect(incomplete.findings).toContainEqual(
		expect.objectContaining({ code: "missing-dependency", severity: "error" }),
	);
});
