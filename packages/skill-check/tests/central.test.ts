import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { inspectionStatus, inspectPrivate, inspectPublic } from "../src/central";
import {
	baselineFor,
	mergeCheckpoint,
	nextCheckpointEntry,
	parseCheckpoint,
	type CheckpointEntry,
} from "../src/checkpoint";
import { registryPath } from "../src/discover";
import { Github, GithubListError, type Repo } from "../src/github";
import { checkSnapshot, version } from "../src/index";
import { digest } from "../src/sampling";

const api = "https://api.github.com";
describe("中央巡检退出策略", () => {
	const clean = { errors: 0, failed: 0, unresolved: 0, incomplete: 0 };
	it.each([{ errors: 2, failed: 32, unresolved: 32 }, { errors: 1 }, { unresolved: 1 }, { failed: 1 }])(
		"定时告警，手动和未知入口严格失败 %o",
		(findings) => {
			const stats = { ...clean, ...findings };
			expect(inspectionStatus(stats, "schedule")).toMatchObject({
				exitCode: 0,
				annotation: expect.stringMatching(/^::warning::/),
			});
			expect(inspectionStatus(stats, "workflow_dispatch").exitCode).toBe(1);
			expect(inspectionStatus(stats).exitCode).toBe(1);
		},
	);
	it.each(["schedule", "workflow_dispatch"])("检查不完整优先失败，正常通过 %s", (event) => {
		expect(inspectionStatus({ ...clean, errors: 2, incomplete: 1 }, event).exitCode).toBe(2);
		expect(inspectionStatus(clean, event)).toEqual({
			exitCode: 0,
			annotation: "",
		});
	});
});
const repoRoute = "/repos/owner/example";
const sha = (id: number) => id.toString(16).padStart(40, "0");
const publicRepo: Repo = {
	id: 1,
	owner: "owner",
	name: "example",
	private: false,
	defaultBranch: "release/stable",
};
const json = (body: unknown, init?: ResponseInit) => Response.json(body, init);

function row(id: number, name: string, owner = "owner", hidden = false) {
	return {
		id,
		name,
		owner: { login: owner },
		private: hidden,
		default_branch: "release/stable",
	};
}

const ref = (branch: string, commit = sha(1)) =>
	json({
		ref: `refs/heads/${branch}`,
		object: { type: "commit", sha: commit },
	});
const directory = (path: string, id: number) => ({
	path,
	type: "tree",
	mode: "040000",
	sha: sha(id),
});
const file = (path: string, id: number, size: number, mode = "100644") => ({
	path,
	type: "blob",
	mode,
	sha: sha(id),
	size,
});
const tree = (id: number, entries: unknown[], truncated = false) => json({ sha: sha(id), truncated, tree: entries });
const blob = (id: number, text: string) =>
	json({
		sha: sha(id),
		size: Buffer.byteLength(text),
		encoding: "base64",
		content: Buffer.from(text).toString("base64"),
	});

function mockApi(routes: Record<string, () => Response>, token?: string, privateRepositories?: string[]) {
	const calls: string[] = [];
	const fetcher: typeof fetch = async (input, init) => {
		const url = new URL(String(input));
		expect(url.origin).toBe(api);
		expect(init?.redirect).toBe("manual");
		expect(new Headers(init?.headers).get("authorization")).toBe(token ? `Bearer ${token}` : null);
		const path = url.pathname + url.search;
		calls.push(path);
		const respond = routes[path];
		if (!respond) return new Response(null, { status: 404 });
		return respond();
	};
	return { calls, github: new Github(token, fetcher, { privateRepositories }) };
}

it.each(["ahead", "diverged"])("公开 Fork 必须由直接上游默认分支历史证明归属 %s", async (status) => {
	const parent = row(2, "base", "other");
	const { github } = mockApi({
		[repoRoute]: () => json({ ...row(1, "example"), fork: true, parent }),
		"/repos/other/base": () => json(parent),
		"/repos/other/base/git/ref/heads/release%2Fstable": () => ref("release/stable", sha(2)),
		[`/repos/other/base/compare/${sha(1)}...${sha(2)}?per_page=1`]: () =>
			json({ status, merge_base_commit: { sha: sha(1) } }),
	});
	const repo = await github.repo("owner", "example");
	expect(await github.inherited(repo, sha(1))).toBe(status === "ahead");
});

it.each(["public", "private", "tampered", "redirect", "normal"])("低配额公开文件读取 %s", async (mode) => {
	const hidden = mode === "private";
	const hash = createHash("sha1").update("blob 2\0{}").digest("hex");
	const raw = `https://raw.githubusercontent.com/owner/example/${sha(1)}/skills-lock.json`;
	const external: string[] = [];
	let blobs = 0;
	const fetcher: typeof fetch = async (input, init) => {
		const url = new URL(String(input));
		if (url.origin !== api) {
			external.push(url.href);
			expect(new Headers(init?.headers).has("authorization")).toBe(false);
			expect(init?.redirect).toBe("manual");
			if (url.href === raw) return new Response(mode === "tampered" ? "[]" : "{}");
			return new Response(null, {
				status: 302,
				headers: { location: mode === "redirect" ? "https://other.example" : raw },
			});
		}
		if (url.pathname === repoRoute)
			return json(row(1, "example", "owner", hidden), {
				headers: { "x-ratelimit-remaining": mode === "normal" ? "500" : "4" },
			});
		if (url.pathname.includes("/git/commits/")) return json({ sha: sha(1), tree: { sha: sha(2) } });
		if (url.pathname.includes("/git/trees/")) return tree(2, [{ ...file("skills-lock.json", 3, 2), sha: hash }]);
		blobs++;
		return json({ sha: hash, size: 2, encoding: "base64", content: "e30=" });
	};
	const github = new Github("synthetic", fetcher, { privateRepositories: hidden ? ["owner/example"] : [] });
	const files = await github.snapshot({ ...publicRepo, private: hidden }, sha(1));
	expect(files.get("skills-lock.json")?.toString()).toBe("{}");
	const ungh = `https://ungh.cc/repos/owner/example/files/${sha(1)}/skills-lock.json`;
	expect(external).toEqual(hidden || mode === "normal" ? [] : mode === "redirect" ? [ungh] : [ungh, raw]);
	expect(blobs).toBe(mode === "public" ? 0 : 1);
});

function dependencyApi(hidden = false) {
	const skills = "ai-plugins/common-tools/skills";
	const caller = "---\nname: caller\ndescription: Private fixture\nmetadata:\n  dependencies: provider\n---\nRead.";
	const provider = "---\nname: provider\ndescription: Supply a helper\n---\nHelp.";
	const registry = (...names: string[]) =>
		JSON.stringify({
			schemaVersion: "1",
			roots: [skills],
			skills: names.map((name) => ({ name, entry: `${skills}/${name}/SKILL.md` })),
		});
	const before = registry("caller", "provider");
	const after = registry("caller");
	const routes: Record<string, () => Response> = {
		"/users/owner/repos?type=owner&per_page=100&page=1": () => json([row(1, "example", "owner", hidden)]),
		[repoRoute]: () => json(row(1, "example", "owner", hidden)),
		[`${repoRoute}/git/ref/heads/dev`]: () => ref("dev", sha(2)),
		[`${repoRoute}/compare/${sha(1)}...${sha(2)}?per_page=1`]: () =>
			json({ status: "ahead", merge_base_commit: { sha: sha(1) } }),
		[`${repoRoute}/git/trees/${sha(31)}`]: () => tree(31, [directory("skills", 41)]),
		[`${repoRoute}/git/trees/${sha(32)}`]: () => tree(32, [directory("skills", 42)]),
		[`${repoRoute}/git/trees/${sha(41)}?recursive=1`]: () =>
			tree(41, [
				directory("caller", 61),
				file("caller/SKILL.md", 71, caller.length),
				directory("provider", 62),
				file("provider/SKILL.md", 72, provider.length),
			]),
		[`${repoRoute}/git/trees/${sha(42)}?recursive=1`]: () =>
			tree(42, [directory("caller", 61), file("caller/SKILL.md", 71, caller.length)]),
		[`${repoRoute}/git/blobs/${sha(51)}`]: () => blob(51, before),
		[`${repoRoute}/git/blobs/${sha(52)}`]: () => blob(52, after),
		[`${repoRoute}/git/blobs/${sha(71)}`]: () => blob(71, caller),
		[`${repoRoute}/git/blobs/${sha(72)}`]: () => blob(72, provider),
	};
	for (const id of [1, 2, 3]) {
		routes[`${repoRoute}/git/commits/${sha(id)}`] = () => json({ sha: sha(id), tree: { sha: sha(10 + id) } });
		routes[`${repoRoute}/git/trees/${sha(10 + id)}`] = () => tree(10 + id, [directory("ai-plugins", 20 + id)]);
		routes[`${repoRoute}/git/trees/${sha(20 + id)}`] = () =>
			tree(20 + id, [
				directory("common-tools", id === 1 ? 31 : 32),
				file("skill-registry.json", id === 2 ? 52 : 51, id === 2 ? after.length : before.length),
				file("other.json", 90, 1),
			]);
	}
	return {
		...mockApi(routes, hidden ? "synthetic-private-token" : undefined, hidden ? ["owner/example"] : undefined),
		before,
		after,
		skills,
		caller,
	};
}

describe("GitHub 中央巡检范围", () => {
	it("保留公开仓库的停用标记，便于调度时排除", async () => {
		const { github } = mockApi({
			"/users/owner/repos?type=owner&per_page=100&page=1": () =>
				json([{ ...row(1, "disabled-repo"), disabled: true }, row(2, "active-repo")]),
		});
		const [disabled, active] = await github.list("owner");
		expect(disabled.disabled).toBe(true);
		expect(active.disabled).toBeFalsy();
	});

	it("按所有者分页并跨页去重，排除仅参与的仓库和私有仓库", async () => {
		const { github, calls } = mockApi({
			"/users/owner/repos?type=owner&per_page=100&page=1": () =>
				json([row(1, "example"), row(2, "participating", "other"), row(3, "hidden", "owner", true)], {
					headers: {
						Link: `<${api}/user/42/repos?per_page=100&page=2>; rel="next"`,
					},
				}),
			"/users/owner/repos?type=owner&per_page=100&page=2": () => json([row(1, "example"), row(4, "new-repository")]),
		});
		expect((await github.list("owner")).map(({ id }) => id)).toEqual([1, 4]);
		expect(calls).toHaveLength(2);
	});

	it("分页限流重试耗尽时携带已确认页面，不把部分发现标为成功", async () => {
		const { github, calls } = mockApi({
			"/users/owner/repos?type=owner&per_page=100&page=1": () =>
				json([row(1, "example")], {
					headers: {
						Link: `<${api}/users/owner/repos?type=owner&per_page=100&page=2>; rel="next"`,
					},
				}),
			"/users/owner/repos?type=owner&per_page=100&page=2": () =>
				json(
					{ message: "synthetic-private-error" },
					{
						status: 429,
						headers: { "retry-after": "0" },
					},
				),
		});
		const error = await github.list("owner").catch((error: unknown) => error);
		expect(error).toBeInstanceOf(GithubListError);
		expect(error).toMatchObject({
			code: "GITHUB_RATE_LIMITED",
			repos: [publicRepo],
		});
		expect(String(error)).not.toContain("synthetic-private-error");
		expect(calls.filter((path) => path.endsWith("page=2"))).toHaveLength(3);
	});

	it("拒绝跨主机分页和重定向、转私有、转移及越权点名", async () => {
		const { github, calls } = mockApi(
			{
				"/users/owner/repos?type=owner&per_page=100&page=1": () =>
					json([row(1, "example")], {
						headers: {
							Link: '<https://other.example/users/owner/repos?page=2>; rel="next"',
						},
					}),
				[repoRoute]: () => json(row(1, "example", "owner", true)),
				"/repos/owner/moved": () => json(row(2, "moved", "other")),
				"/repos/owner/redirect": () =>
					new Response(null, {
						status: 301,
						headers: { location: "https://other.example" },
					}),
			},
			"synthetic-public-token",
		);
		await expect(github.list("owner")).rejects.toMatchObject({
			code: "GITHUB_PAGINATION_INVALID",
			repos: [publicRepo],
		});
		await expect(github.snapshot(publicRepo, sha(1))).rejects.toMatchObject({
			code: "GITHUB_ACCESS_SCOPE",
		});
		await expect(github.repo("owner", "moved")).rejects.toMatchObject({
			code: "GITHUB_ACCESS_SCOPE",
		});
		await expect(github.repo("owner", "redirect")).rejects.toMatchObject({
			code: "GITHUB_REDIRECT_REJECTED",
		});
		expect(calls).toHaveLength(4);

		const scoped = mockApi({ [repoRoute]: () => json(row(1, "example", "owner", true)) }, "synthetic-private-token", [
			"owner/example",
		]);
		await expect(scoped.github.repo("owner", "unlisted")).rejects.toMatchObject({ code: "GITHUB_ACCESS_SCOPE" });
		await expect(scoped.github.repo("owner", "example")).resolves.toMatchObject({ private: true });
		expect(scoped.calls).toEqual([repoRoute]);
	});

	it.each(["dev", "main", "release/stable"])("按顺序选择相应分支 %s 并固定提交", async (branch) => {
		const { github, calls } = mockApi({
			[repoRoute]: () => json(row(1, "example")),
			[`${repoRoute}/git/ref/heads/${encodeURIComponent(branch)}`]: () => ref(branch),
		});
		await expect(github.head(publicRepo)).resolves.toEqual({
			branch,
			sha: sha(1),
		});
		expect(calls.filter((path) => path.includes("/git/ref/"))).toEqual(
			["dev", "main", "release/stable"]
				.slice(0, ["dev", "main", "release/stable"].indexOf(branch) + 1)
				.map((candidate) => `${repoRoute}/git/ref/heads/${encodeURIComponent(candidate)}`),
		);
	});

	it("区分空仓和网络中断，不把故障当作 dev 缺失", async () => {
		const { github } = mockApi({
			[repoRoute]: () => json(row(1, "example")),
			[`${repoRoute}/git/ref/heads/dev`]: () => json({ message: "Git Repository is empty." }, { status: 409 }),
		});
		await expect(github.head(publicRepo)).resolves.toBeNull();
		const unavailable = vi.fn(async (input: URL | RequestInfo) => {
			if (new URL(String(input)).pathname === repoRoute) return json(row(1, "example"));
			throw new Error("synthetic-transport-secret");
		});
		const error = await new Github(undefined, unavailable).head(publicRepo).catch((error: unknown) => error);
		expect(error).toMatchObject({ code: "GITHUB_NETWORK_FAILED" });
		expect(String(error)).not.toContain("synthetic-transport-secret");
		expect(unavailable.mock.calls.map(([input]) => new URL(String(input)).pathname)).toEqual([
			repoRoute,
			`${repoRoute}/git/ref/heads/dev`,
		]);
	});

	it("无关提交与技能树键无关，仅锁文件变更触发重新读取，移除最后技能根也能检测", async () => {
		const root = (id: number, lock: number, docs: number, hasSkills = true) =>
			tree(id, [
				...(hasSkills ? [directory(".agents", 20)] : []),
				file("skills-lock.json", lock, 2),
				directory("docs", docs),
			]);
		const { github, calls } = mockApi({
			[repoRoute]: () => json(row(1, "example")),
			...Object.fromEntries(
				[1, 2, 3, 4].map((commit) => [
					`${repoRoute}/git/commits/${sha(commit)}`,
					() =>
						json({
							sha: sha(commit),
							tree: { sha: sha(10 + commit) },
						}),
				]),
			),
			[`${repoRoute}/git/trees/${sha(11)}`]: () => root(11, 40, 61),
			[`${repoRoute}/git/trees/${sha(12)}`]: () => root(12, 40, 62),
			[`${repoRoute}/git/trees/${sha(13)}`]: () => root(13, 41, 62),
			[`${repoRoute}/git/trees/${sha(14)}`]: () => root(14, 41, 62, false),
			[`${repoRoute}/git/trees/${sha(20)}`]: () => tree(20, [directory("skills", 30)]),
		});
		const original = await github.treeKey(publicRepo, sha(1));
		expect(await github.treeKey(publicRepo, sha(2))).toBe(original);
		const lockChanged = await github.treeKey(publicRepo, sha(3));
		expect(lockChanged).not.toBe(original);
		expect(await github.treeKey(publicRepo, sha(4))).not.toBe(lockChanged);
		expect(calls.some((path) => path.includes("/git/blobs/") || path.includes("recursive="))).toBe(false);
	});

	it("仅 Registry 变化使树键失效，固定提交读取对应清单并复核未修改的调用方", async () => {
		const { github, calls, before, after, skills, caller } = dependencyApi();
		const key = await github.treeKey(publicRepo, sha(2));
		expect(await github.treeKey(publicRepo, sha(3))).not.toBe(key);
		expect(calls.some((path) => path.includes("/git/blobs/") || path.includes("recursive="))).toBe(false);
		const old = await github.snapshot(publicRepo, sha(1));
		const current = await github.snapshot(publicRepo, sha(2));
		expect(old.get(registryPath)?.toString()).toBe(before);
		const local = new Map([
			[registryPath, Buffer.from(after)],
			[`${skills}/caller/SKILL.md`, Buffer.from(caller)],
		]);
		expect(current).toEqual(local);
		const report = checkSnapshot(current, old, undefined, undefined, true);
		expect(report.exitCode).toBe(1);
		expect(report.skills).toContainEqual(
			expect.objectContaining({ path: `${skills}/caller`, skipped: false, changes: [] }),
		);
		expect(report.findings).toContainEqual(expect.objectContaining({ code: "missing-dependency" }));
		expect(checkSnapshot(await github.snapshot(publicRepo, sha(3)), old).exitCode).toBe(2);
	});

	it("相同提交升级规则仍检查依赖，私有巡检只返回计数", async () => {
		const { github } = dependencyApi();
		const source = { repository: "owner/central", workflow: "check.yml", branch: "main" };
		const baseline = { sha: sha(2), tree: await github.treeKey(publicRepo, sha(2)), rules: "0.1.0" };
		const model = { pending: [], completed: [], month: "2026-12", cursor: digest("policy") };
		const prior = { schemaVersion: 1, source, entries: [{ id: 1, branch: "dev", issues: [], baseline, model }] };
		const result = await inspectPublic({
			api: github,
			owner: "owner",
			source,
			month: model.month,
			policy: "policy",
			prior,
		});
		expect(version).not.toBe(baseline.rules);
		expect(result.stats).toMatchObject({ checked: 1, errors: 1, skipped: 0 });
		expect(result.checkpoint.entries[0].baseline).toEqual(baseline);
		expect(result.signals[0].issues).toContain("missing-dependency");
		expect(JSON.stringify(result)).not.toMatch(/ai-plugins|Private fixture|caller|provider/);
		const scoped = dependencyApi(true);
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		try {
			const stats = await inspectPrivate(scoped.github, "owner", { example: sha(1) });
			expect(stats).toMatchObject({ checked: 1, errors: 1, incomplete: 0, policySkipped: 1 });
			expect(Object.values(stats).every((value) => typeof value === "number")).toBe(true);
			expect(scoped.calls.every((path) => path.startsWith(repoRoute))).toBe(true);
			expect(log).not.toHaveBeenCalled();
		} finally {
			log.mockRestore();
		}
	});

	it.each([
		{ label: "单文件", size: 2 * 1024 * 1024 + 1, count: 0, assetSize: 0 },
		{ label: "总文件数", size: 1, count: 5000, assetSize: 0 },
		{ label: "总字节数", size: 1, count: 16, assetSize: 2 * 1024 * 1024 },
	])("Registry 占用快照的$label预算，超限前不请求 blob", async ({ size, count, assetSize }) => {
		const { github, calls } = mockApi({
			[repoRoute]: () => json(row(1, "example")),
			[`${repoRoute}/git/commits/${sha(1)}`]: () => json({ sha: sha(1), tree: { sha: sha(11) } }),
			[`${repoRoute}/git/trees/${sha(11)}`]: () => tree(11, [directory("ai-plugins", 21)]),
			[`${repoRoute}/git/trees/${sha(21)}`]: () =>
				tree(21, [file("skill-registry.json", 50, size), directory("common-tools", 22)]),
			[`${repoRoute}/git/trees/${sha(22)}`]: () => tree(22, [directory("skills", 23)]),
			[`${repoRoute}/git/trees/${sha(23)}?recursive=1`]: () =>
				tree(
					23,
					Array.from({ length: count }, (_, i) => file(`asset-${i}`, i + 100, assetSize)),
				),
		});
		await expect(github.snapshot(publicRepo, sha(1))).rejects.toMatchObject({ code: "GITHUB_SNAPSHOT_LIMIT" });
		expect(calls.some((path) => path.includes("/git/blobs/"))).toBe(false);
	});

	it("Registry 链接或目录只留占位，树截断或 blob 丢失不能降级为无清单", async () => {
		let item: unknown = file("skill-registry.json", 51, 1, "120000");
		let truncated = false;
		const { github, calls } = mockApi({
			[repoRoute]: () => json(row(1, "example")),
			[`${repoRoute}/git/commits/${sha(1)}`]: () => json({ sha: sha(1), tree: { sha: sha(11) } }),
			[`${repoRoute}/git/trees/${sha(11)}`]: () => tree(11, [directory("ai-plugins", 21)]),
			[`${repoRoute}/git/trees/${sha(21)}`]: () => tree(21, [item], truncated),
		});
		expect((await github.snapshot(publicRepo, sha(1))).get(registryPath)).toBeNull();
		item = directory("skill-registry.json", 51);
		expect((await github.snapshot(publicRepo, sha(1))).get(registryPath)).toBeNull();
		expect(calls.some((path) => path.includes(sha(51)))).toBe(false);
		item = file("skill-registry.json", 51, 1);
		await expect(github.snapshot(publicRepo, sha(1))).rejects.toMatchObject({ code: "GITHUB_REQUEST_FAILED" });
		truncated = true;
		await expect(github.snapshot(publicRepo, sha(1))).rejects.toMatchObject({ code: "GITHUB_TREE_TRUNCATED" });
	});

	it("固定提交读取受控根与附件，递归目录截断时逐层补取，保留链接占位", async () => {
		const script = 'throw new Error("do not execute simulated skill")';
		const { github, calls } = mockApi({
			[repoRoute]: () => json(row(1, "example")),
			[`${repoRoute}/git/commits/${sha(1)}`]: () => json({ sha: sha(1), tree: { sha: sha(11) } }),
			[`${repoRoute}/git/trees/${sha(11)}`]: () =>
				tree(11, [
					directory(".agents", 20),
					directory("ai-plugins", 21),
					file("skills-lock.json", 40, 2),
					file("unrelated", 99, 300),
				]),
			[`${repoRoute}/git/trees/${sha(20)}`]: () => tree(20, [directory("skills", 30)]),
			[`${repoRoute}/git/trees/${sha(21)}`]: () => tree(21, [directory("example-plugin", 22)]),
			[`${repoRoute}/git/trees/${sha(22)}`]: () => tree(22, [file("skills", 46, 8, "120000")]),
			[`${repoRoute}/git/trees/${sha(30)}?recursive=1`]: () => tree(30, [], true),
			[`${repoRoute}/git/trees/${sha(30)}`]: () => tree(30, [directory("示 例", 31)]),
			[`${repoRoute}/git/trees/${sha(31)}`]: () =>
				tree(31, [
					file("SKILL.md", 42, 4),
					file("example-link", 44, 8, "120000"),
					file("script.mjs", 45, script.length, "100755"),
				]),
			[`${repoRoute}/git/blobs/${sha(40)}`]: () => blob(40, "{}"),
			[`${repoRoute}/git/blobs/${sha(42)}`]: () => blob(42, "---\n"),
			[`${repoRoute}/git/blobs/${sha(45)}`]: () => blob(45, script),
		});
		const files = await github.snapshot(publicRepo, sha(1));
		expect(files.get(".agents/skills/示 例/SKILL.md")?.toString()).toBe("---\n");
		expect(files.get(".agents/skills/示 例/script.mjs")?.toString()).toBe(script);
		expect(files.get(".agents/skills/示 例/example-link")).toBeNull();
		expect(files.get("ai-plugins/example-plugin/skills")).toBeNull();
		expect(files.get("skills-lock.json")?.toString()).toBe("{}");
		expect(calls.filter((path) => path.includes("/git/blobs/"))).toHaveLength(3);
	});

	it.each([
		{
			entries: [file("../escape", 44, 8)],
			truncated: false,
			code: "GITHUB_TREE_INVALID",
		},
		{
			entries: [file("giant.txt", 44, 3 * 1024 * 1024)],
			truncated: false,
			code: "GITHUB_SNAPSHOT_LIMIT",
		},
		{ entries: [], truncated: true, code: "GITHUB_TREE_TRUNCATED" },
	])("超过快照边界时拒绝读取 $code", async ({ entries, truncated, code }) => {
		const { github, calls } = mockApi({
			[repoRoute]: () => json(row(1, "example")),
			[`${repoRoute}/git/commits/${sha(1)}`]: () => json({ sha: sha(1), tree: { sha: sha(11) } }),
			[`${repoRoute}/git/trees/${sha(11)}`]: () => tree(11, [directory(".agents", 20)]),
			[`${repoRoute}/git/trees/${sha(20)}`]: () => tree(20, [directory("skills", 30)]),
			[`${repoRoute}/git/trees/${sha(30)}?recursive=1`]: () => tree(30, entries, truncated),
			[`${repoRoute}/git/trees/${sha(30)}`]: () => tree(30, [], true),
		});
		await expect(github.snapshot(publicRepo, sha(1))).rejects.toMatchObject({
			code,
		});
		expect(calls.some((path) => path.includes("/git/blobs/"))).toBe(false);
	});
});

describe("中央公开检查点", () => {
	const source = {
		repository: "owner/central",
		workflow: "skill-check.yml",
		branch: "main",
	};
	const original: CheckpointEntry = {
		id: 1,
		branch: "dev",
		baseline: { sha: sha(1), tree: sha(11), rules: "v1" },
		issues: ["EVAL_REMOVED"],
		model: { pending: ["a".repeat(64)], completed: [], month: "2026-01" },
	};
	const artifact = { schemaVersion: 1, source, entries: [original] };

	it("校验来源、版本、唯一 ID 和状态字段，不保留未知原文", () => {
		expect(parseCheckpoint(artifact, { ...source, branch: "preview" })).toBeNull();
		expect(parseCheckpoint({ ...artifact, schemaVersion: 2 }, source)).toBeNull();
		expect(parseCheckpoint({ ...artifact, entries: [original, original] }, source)).toBeNull();
		const withExtra = {
			...artifact,
			entries: [{ ...original, privateSource: "synthetic-private-mark" }],
		};
		expect(parseCheckpoint(JSON.stringify(withExtra), source)?.entries).toEqual([original]);
		const badModel = {
			...original,
			model: { ...original.model, pending: ["synthetic-private-mark"] },
		};
		expect(parseCheckpoint({ ...artifact, entries: [badModel] }, source)).toBeNull();
	});

	it("点名时只合并仍核实公开的记录，保留无变化补测和月度轮换，撤权清队", () => {
		const second = { ...original, id: 2, issues: [] };
		const third = { ...original, id: 3 };
		const previous = parseCheckpoint({ ...artifact, entries: [original, second, third] }, source);
		const verified = new Map([
			[1, { ...publicRepo, private: true }],
			[2, { ...publicRepo, id: 2, name: "public-second" }],
		]);
		expect(mergeCheckpoint(source, previous, verified, new Map()).entries).toEqual([second]);
		expect(mergeCheckpoint(source, previous, verified, new Map([[2, null]])).entries).toEqual([]);
	});

	it("区分相同提交、规则升级、分支切换、历史分叉和祖先查询失败", async () => {
		const head = { branch: "dev", sha: sha(2) };
		const ancestor = vi.fn(async () => true);
		await expect(baselineFor({ ancestor }, publicRepo, { ...head, sha: sha(1) }, original, "v1")).resolves.toEqual({
			history: "unchanged",
			baseline: original.baseline,
		});
		await expect(baselineFor({ ancestor }, publicRepo, head, original, "v2")).resolves.toEqual({
			history: "rules-changed",
			baseline: original.baseline,
		});
		await expect(baselineFor({ ancestor }, publicRepo, { ...head, branch: "main" }, original, "v1")).resolves.toEqual({
			history: "branch-changed",
		});
		ancestor.mockResolvedValueOnce(false);
		await expect(baselineFor({ ancestor }, publicRepo, head, original, "v1")).resolves.toEqual({ history: "diverged" });
		ancestor.mockRejectedValueOnce(new Error("network error"));
		await expect(baselineFor({ ancestor }, publicRepo, head, original, "v1")).rejects.toThrow("network error");
	});

	it("失败保留静态基线、未清问题和相同分支的模型状态，分支隔离后才能推进", () => {
		const head = { branch: "dev", sha: sha(2) };
		const failed = nextCheckpointEntry(publicRepo, head, original, {
			failed: true,
			issues: ["READ_FAILED"],
		});
		expect(failed).toEqual({
			...original,
			issues: ["READ_FAILED", "EVAL_REMOVED"],
		});
		const changed = nextCheckpointEntry(publicRepo, { ...head, branch: "main" }, original, {
			failed: true,
			issues: [],
		});
		expect(changed).toEqual({
			id: 1,
			branch: "main",
			issues: ["EVAL_REMOVED"],
		});
		const baseline = { sha: head.sha, tree: sha(12), rules: "v1" };
		expect(nextCheckpointEntry(publicRepo, head, failed, { baseline, issues: [] })).toEqual({
			...original,
			baseline,
			issues: [],
		});
		expect(() =>
			nextCheckpointEntry({ ...publicRepo, private: true }, head, original, {
				baseline,
				issues: [],
			}),
		).toThrow("CHECKPOINT_REPOSITORY_PRIVATE");
	});
});

it("本仓同树旧规则重检，失败保留基线，成功后可跳过，私有巡检只给计数", async () => {
	const owner = "ruan-cat";
	const repo = { ...publicRepo, owner, name: "monorepo" };
	const source = { repository: "ruan-cat/monorepo", workflow: "check.yml", branch: "main" };
	const baseline = { sha: sha(1), tree: sha(11), rules: version };
	const model = { pending: [], completed: [], month: "2026-12", cursor: digest("policy") };
	const prior = { schemaVersion: 1, source, entries: [{ id: 1, branch: "dev", issues: [], baseline, model }] };
	const files = new Map<string, Buffer>();
	for (const plugin of ["common-tools", "dev-skills", "low-frequency-skill"]) {
		const body = plugin === "common-tools" ? "metadata:\n  dependencies: provider\n" : "";
		files.set(
			`ai-plugins/${plugin}/skills/${plugin}/SKILL.md`,
			Buffer.from(`---\nname: ${plugin}\ndescription: Read sample\n${body}---\nRead.`),
		);
	}
	const api = {
		list: async () => [repo],
		repo: async () => repo,
		head: async () => ({ branch: "dev", sha: baseline.sha }),
		treeKey: async () => baseline.tree,
		snapshot: vi.fn(async () => files),
		ancestor: async () => true,
	};
	const options = { api, owner, source, month: model.month, policy: "policy", prior };
	const failed = await inspectPublic(options);
	expect(failed.stats).toMatchObject({ checked: 1, errors: 1, skipped: 0 });
	expect(failed.checkpoint.entries[0].baseline).toEqual(baseline);
	expect(failed.signals[0].issues).toContain("missing-dependency");
	const privateApi = { ...api, repo: async () => ({ ...repo, private: true }) };
	const stats = await inspectPrivate(privateApi, owner, { monorepo: baseline.sha });
	expect(stats).toMatchObject({ errors: 1, incomplete: 0 });
	expect(Object.values(stats).every((value) => typeof value === "number")).toBe(true);
	files.set(
		"ai-plugins/dev-skills/skills/provider/SKILL.md",
		Buffer.from("---\nname: provider\ndescription: test\n---\nRead."),
	);
	const passed = await inspectPublic(options);
	expect(passed.checkpoint.entries[0].baseline?.rules).toBe(`${version}-distribution-v1`);
	api.snapshot.mockClear();
	const again = await inspectPublic({ ...options, prior: passed.checkpoint });
	expect(again.stats).toMatchObject({ checked: 0, skipped: 1 });
	expect(api.snapshot).not.toHaveBeenCalled();
});

it("固定提交只读取三根，第四根不能补全官方断链", async () => {
	const repo = { ...publicRepo, owner: "ruan-cat", name: "monorepo" };
	const route = "/repos/ruan-cat/monorepo";
	const plugins = ["common-tools", "dev-skills", "low-frequency-skill", "other"];
	const local = new Map<string, Buffer>();
	const routes: Record<string, () => Response> = {
		[route]: () => json(row(1, "monorepo", "ruan-cat")),
		[`${route}/git/commits/${sha(1)}`]: () => json({ sha: sha(1), tree: { sha: sha(2) } }),
		[`${route}/git/trees/${sha(2)}`]: () => tree(2, [directory("ai-plugins", 3)]),
		[`${route}/git/trees/${sha(3)}`]: () =>
			tree(
				3,
				plugins.map((plugin, i) => directory(plugin, 10 + i)),
			),
	};
	for (const [i, plugin] of plugins.slice(0, 3).entries()) {
		const body = i ? "" : "metadata:\n  dependencies: provider\n";
		const text = `---\nname: ${plugin}\ndescription: Sample\n${body}---\nRead.`;
		local.set(`ai-plugins/${plugin}/skills/${plugin}/SKILL.md`, Buffer.from(text));
		routes[`${route}/git/trees/${sha(10 + i)}`] = () => tree(10 + i, [directory("skills", 20 + i)]);
		routes[`${route}/git/trees/${sha(20 + i)}?recursive=1`] = () =>
			tree(20 + i, [directory(plugin, 30 + i), file(`${plugin}/SKILL.md`, 40 + i, text.length)]);
		routes[`${route}/git/blobs/${sha(40 + i)}`] = () => blob(40 + i, text);
	}
	const { github } = mockApi(routes);
	const remote = await github.snapshot(repo, sha(1));
	expect(remote).toEqual(local);
	const report = checkSnapshot(remote, undefined, undefined, undefined, false, true);
	expect(report.exitCode).toBe(1);
	expect(report.findings).toContainEqual(expect.objectContaining({ code: "missing-dependency" }));
	expect(report).toEqual(checkSnapshot(local, undefined, undefined, undefined, false, true));
});
