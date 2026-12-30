import { createHash } from "node:crypto";
import { ofetch } from "ofetch";
import { distributionRoot, registryPath } from "./discover";

export function isDistribution(repo: Repo) {
	return repo.owner.toLowerCase() === "ruan-cat" && repo.name.toLowerCase() === "monorepo";
}

const origin = "https://api.github.com";
const ownerPattern = /^[a-z\d](?:[a-z\d-]{0,38})$/i;
const repoPattern = /^[a-z\d_.-]{1,100}$/i;
const maxBlobBytes = 2 * 1024 * 1024;
const maxSnapshotBytes = 32 * 1024 * 1024;
const maxTreeResponseBytes = 8 * 1024 * 1024;
const maxFiles = 5000;
const maxTrees = 512;

export interface Repo {
	id: number;
	owner: string;
	name: string;
	private: boolean;
	disabled?: boolean;
	parent?: Repo;
	defaultBranch: string;
}

export interface GithubHead {
	branch: string;
	sha: string;
}

export class GithubError extends Error {
	constructor(
		readonly code: string,
		readonly status?: number,
	) {
		super(code);
	}
}

export class GithubListError extends GithubError {
	constructor(
		readonly repos: Repo[],
		cause: unknown,
	) {
		super(
			cause instanceof GithubError ? cause.code : "GITHUB_DISCOVERY_FAILED",
			cause instanceof GithubError ? cause.status : undefined,
		);
	}
}

interface TreeEntry {
	path: string;
	sha: string;
	mode: "040000" | "100644" | "100755" | "120000" | "160000";
	size: number;
}

export function isGithubSha(value: unknown): value is string {
	return typeof value === "string" && /^(?:[a-f\d]{40}|[a-f\d]{64})$/.test(value) && /[a-f1-9]/.test(value);
}

export function isGithubBranch(value: unknown): value is string {
	return (
		typeof value === "string" &&
		value.length > 0 &&
		value.length <= 255 &&
		!/[\x00-\x20\x7f~^:?*\[\\]/.test(value) &&
		!value.includes("..") &&
		!value.includes("@{") &&
		!value.endsWith(".") &&
		value !== "@" &&
		value.split("/").every((part) => part && !part.startsWith(".") && !part.endsWith(".lock"))
	);
}

function validRepository(owner: string, name: string): boolean {
	return ownerPattern.test(owner) && repoPattern.test(name) && name !== "." && name !== "..";
}

function record(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== "object" || Array.isArray(value)) throw new GithubError("GITHUB_RESPONSE_INVALID");
	return value as Record<string, unknown>;
}

function parseRepo(value: unknown): Repo {
	const item = record(value);
	const owner = record(item.owner).login;
	if (
		typeof owner !== "string" ||
		typeof item.name !== "string" ||
		!validRepository(owner, item.name) ||
		!Number.isSafeInteger(item.id) ||
		(item.id as number) <= 0 ||
		typeof item.private !== "boolean" ||
		!isGithubBranch(item.default_branch) ||
		(item.visibility !== undefined &&
			(item.private ? item.visibility !== "private" && item.visibility !== "internal" : item.visibility !== "public"))
	) {
		throw new GithubError("GITHUB_REPOSITORY_INVALID");
	}
	return {
		id: item.id as number,
		owner,
		name: item.name,
		private: item.private,
		...(item.disabled === true && { disabled: true }),
		defaultBranch: item.default_branch,
	};
}

function safePath(path: string, recursive: boolean): boolean {
	return (
		path.length <= 1024 &&
		!/[\\:\x00-\x1f\x7f]/.test(path) &&
		(recursive || !path.includes("/")) &&
		path.split("/").every((part) => part && part !== "." && part !== ".." && part.toLowerCase() !== ".git")
	);
}

function parseTree(value: unknown, sha: string, recursive: boolean): { entries: TreeEntry[]; truncated: boolean } {
	const tree = record(value);
	if (tree.sha !== sha || typeof tree.truncated !== "boolean" || !Array.isArray(tree.tree)) {
		throw new GithubError("GITHUB_TREE_INVALID");
	}
	const paths = new Set<string>();
	const entries = tree.tree.map((entry: unknown): TreeEntry => {
		const { path, type, mode, sha, size } = record(entry);
		if (typeof path !== "string" || !safePath(path, recursive) || paths.has(path) || !isGithubSha(sha)) {
			throw new GithubError("GITHUB_TREE_INVALID");
		}
		paths.add(path);
		switch (mode) {
			case "040000":
				if (type === "tree") return { path, sha, mode, size: 0 };
				break;
			case "160000":
				if (type === "commit") return { path, sha, mode, size: 0 };
				break;
			case "120000":
				if (type === "blob") return { path, sha, mode, size: 0 };
				break;
			case "100644":
			case "100755":
				if (type === "blob" && typeof size === "number" && Number.isSafeInteger(size) && size >= 0) {
					return { path, sha, mode, size };
				}
		}
		throw new GithubError("GITHUB_TREE_INVALID");
	});
	if (recursive && !tree.truncated) {
		const directories = new Set(entries.filter((entry) => entry.mode === "040000").map((entry) => entry.path));
		for (const { path } of entries) {
			const separator = path.lastIndexOf("/");
			if (separator !== -1 && !directories.has(path.slice(0, separator))) {
				throw new GithubError("GITHUB_TREE_INVALID");
			}
		}
	}
	return { entries, truncated: tree.truncated };
}

async function readJson(response: Response, limit: number): Promise<unknown> {
	if (!response.body) throw new GithubError("GITHUB_RESPONSE_INVALID");
	if (Number(response.headers.get("content-length")) > limit) {
		await response.body.cancel().catch(() => undefined);
		throw new GithubError("GITHUB_RESPONSE_LIMIT");
	}
	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.byteLength;
			if (size > limit) {
				await reader.cancel().catch(() => undefined);
				throw new GithubError("GITHUB_RESPONSE_LIMIT");
			}
			chunks.push(value);
		}
		return JSON.parse(Buffer.concat(chunks, size).toString("utf8")) as unknown;
	} catch (error) {
		throw error instanceof GithubError ? error : new GithubError("GITHUB_RESPONSE_INVALID");
	} finally {
		reader.releaseLock();
	}
}

function optionalNextPage(response: Response, current: URL, page: number): boolean {
	const link = response.headers.get("link");
	if (!link) return false;
	const next = link.split(",").filter((part) => /;\s*rel\s*=\s*"next"(?:\s*;|\s*$)/i.test(part));
	if (next.length === 0) return false;
	const match = /^\s*<([^>]+)>/.exec(next[0]!);
	if (!match || next.length !== 1) throw new GithubError("GITHUB_PAGINATION_INVALID");
	const expected = new URL(current);
	expected.searchParams.set("page", String(page + 1));
	let target: URL;
	try {
		target = new URL(match[1]!);
	} catch {
		throw new GithubError("GITHUB_PAGINATION_INVALID");
	}
	const ownerRoute =
		target.pathname.toLowerCase() === expected.pathname.toLowerCase() || /^\/user\/\d+\/repos$/.test(target.pathname);
	if (
		target.origin !== expected.origin ||
		!ownerRoute ||
		target.username ||
		target.password ||
		target.hash ||
		target.searchParams.getAll("page").length !== 1 ||
		target.searchParams.get("page") !== String(page + 1)
	) {
		throw new GithubError("GITHUB_PAGINATION_INVALID");
	}
	return true;
}

export class Github {
	private readonly privateRepositories: Set<string>;
	private remaining = Infinity;
	private unghUnavailable = false;

	constructor(
		private readonly token?: string,
		private readonly fetcher: typeof fetch = fetch,
		options: { privateRepositories?: readonly string[] } = {},
	) {
		const entries = options.privateRepositories ?? [];
		for (const entry of entries) {
			const [owner, name, extra] = entry.split("/");
			if (!owner || !name || extra !== undefined || !validRepository(owner, name)) {
				throw new GithubError("GITHUB_ACCESS_SCOPE");
			}
		}
		this.privateRepositories = new Set(entries.map((entry) => entry.toLowerCase()));
	}

	async list(owner: string): Promise<Repo[]> {
		if (!ownerPattern.test(owner) || this.privateRepositories.size > 0) throw new GithubError("GITHUB_ACCESS_SCOPE");
		const repos = new Map<number, Repo>();
		try {
			for (let page = 1; page <= 1000; page++) {
				const url = new URL(`/users/${owner}/repos?type=owner&per_page=100&page=${page}`, origin);
				const response = await this.request(url);
				const items = await readJson(response, maxTreeResponseBytes);
				if (!Array.isArray(items) || items.length > 100) throw new GithubError("GITHUB_PAGINATION_INVALID");
				for (const item of items) {
					const repo = parseRepo(item);
					if (!repo.private && repo.owner.toLowerCase() === owner.toLowerCase()) repos.set(repo.id, repo);
				}
				if (!optionalNextPage(response, url, page)) return [...repos.values()];
				if (items.length === 0) throw new GithubError("GITHUB_PAGINATION_INVALID");
			}
			throw new GithubError("GITHUB_PAGINATION_LIMIT");
		} catch (error) {
			throw new GithubListError([...repos.values()], error);
		}
	}

	async repo(owner: string, name: string): Promise<Repo> {
		const scopedPrivate = this.privateRepositories.size > 0;
		const key = `${owner}/${name}`.toLowerCase();
		if (!validRepository(owner, name) || (scopedPrivate && (!this.token || !this.privateRepositories.has(key)))) {
			throw new GithubError("GITHUB_ACCESS_SCOPE");
		}
		const data = record(await this.json(`/repos/${owner}/${name}`));
		const verified = parseRepo(data);
		if (`${verified.owner}/${verified.name}`.toLowerCase() !== key || verified.private !== scopedPrivate) {
			throw new GithubError("GITHUB_ACCESS_SCOPE");
		}
		if (!scopedPrivate && data.fork === true && data.parent) {
			const parent = parseRepo(data.parent);
			if (!parent.private && parent.id !== verified.id) verified.parent = parent;
		}
		return verified;
	}

	async inherited(repo: Repo, sha: string): Promise<boolean> {
		if (repo.private || !repo.parent || repo.parent.private || !isGithubSha(sha)) return false;
		const parent = await this.verifyIdentity(repo.parent);
		const route = this.route(parent);
		const ref = record(await this.json(`${route}/git/ref/heads/${encodeURIComponent(parent.defaultBranch)}`));
		const commit = record(ref.object);
		if (ref.ref !== "refs/heads/" + parent.defaultBranch || commit.type !== "commit" || !isGithubSha(commit.sha))
			throw new GithubError("GITHUB_REF_INVALID");
		return this.ancestor(parent, sha, commit.sha);
	}

	async head(repo: Repo): Promise<GithubHead | null> {
		const route = this.route(repo);
		const { defaultBranch } = await this.verifyIdentity(repo);
		for (const branch of new Set(["dev", "main", defaultBranch])) {
			const path = `/git/ref/heads/${encodeURIComponent(branch)}`;
			const response = await this.request(new URL(route + path, origin), [404, 409]);
			if (response.status === 404) {
				await response.body?.cancel().catch(() => undefined);
				await this.verifyIdentity(repo);
				continue;
			}
			const body = record(await readJson(response, 1024 * 1024));
			if (response.status === 409) {
				if (body.message === "Git Repository is empty.") return null;
				throw new GithubError("GITHUB_REQUEST_FAILED", 409);
			}
			const object = record(body.object);
			if (body.ref !== `refs/heads/${branch}` || object.type !== "commit" || !isGithubSha(object.sha)) {
				throw new GithubError("GITHUB_REF_INVALID");
			}
			return { branch, sha: object.sha };
		}
		const response = await this.request(new URL(`${route}/commits?per_page=1`, origin), [409]);
		const commits = await readJson(response, 1024 * 1024);
		if (
			(response.status === 409 && record(commits).message === "Git Repository is empty.") ||
			(Array.isArray(commits) && commits.length === 0)
		)
			return null;
		throw new GithubError("GITHUB_REF_UNAVAILABLE");
	}

	async snapshot(repo: Repo, sha: string): Promise<Map<string, Buffer | null>> {
		const { route, roots, tree } = await this.skillRoots(repo, sha);
		const files = new Map<string, TreeEntry>();
		let bytes = 0;
		const addFile = (path: string, entry: TreeEntry) => {
			if (!safePath(path, true) || files.has(path)) throw new GithubError("GITHUB_TREE_INVALID");
			bytes += entry.size;
			if (files.size >= maxFiles || entry.size > maxBlobBytes || bytes > maxSnapshotBytes) {
				throw new GithubError("GITHUB_SNAPSHOT_LIMIT");
			}
			files.set(path, entry);
		};
		const readSkillRoot = async (path: string, root: TreeEntry) => {
			if (root.mode !== "040000") {
				if (root.mode === "120000" || root.mode === "160000") addFile(path, root);
				return;
			}
			const recursive = await tree(root.sha, true);
			if (!recursive.truncated) {
				for (const entry of recursive.entries) {
					if (entry.mode !== "040000") addFile(`${path}/${entry.path}`, entry);
				}
				return;
			}
			const pending = [{ path, sha: root.sha }];
			for (const current of pending) {
				const level = await tree(current.sha);
				for (const entry of level.entries) {
					const path = `${current.path}/${entry.path}`;
					if (!safePath(path, true)) throw new GithubError("GITHUB_TREE_INVALID");
					if (entry.mode === "040000") {
						if (pending.length >= maxTrees) throw new GithubError("GITHUB_SNAPSHOT_LIMIT");
						pending.push({ path, sha: entry.sha });
					} else addFile(path, entry);
				}
			}
		};
		for (const [path, entry] of roots) {
			if (path === "skills-lock.json" || path === registryPath) addFile(path, entry);
			else await readSkillRoot(path, entry);
		}
		const result = new Map<string, Buffer | null>();
		const blobs = new Map<string, Buffer>();
		for (const [path, entry] of files) {
			if (entry.mode !== "100644" && entry.mode !== "100755") {
				result.set(path, null);
				continue;
			}
			let blob = blobs.get(entry.sha);
			// 为身份、可见性、历史和树查询保留 REST 配额。第三方只读取已核验公开仓的固定提交。
			if (!blob && !repo.private && !this.unghUnavailable && this.remaining <= files.size + 100) {
				try {
					blob = await this.publicBlob(route, sha, path, entry);
				} catch {
					this.unghUnavailable = true;
				}
			}
			blob ??= await this.blob(route, entry);
			if (blob.length !== entry.size) throw new GithubError("GITHUB_BLOB_INVALID");
			blobs.set(entry.sha, blob);
			result.set(path, Buffer.from(blob));
		}
		return result;
	}

	async treeKey(repo: Repo, sha: string): Promise<string> {
		const { roots } = await this.skillRoots(repo, sha);
		const objects = [...roots]
			.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
			.map(([path, { mode, sha }]) => [path, mode, sha]);
		return createHash("sha256").update(JSON.stringify(objects)).digest("hex");
	}

	async ancestor(repo: Repo, base: string, head: string): Promise<boolean> {
		if (!isGithubSha(base) || !isGithubSha(head)) throw new GithubError("GITHUB_COMMIT_INVALID");
		if (base === head) return true;
		await this.verifyIdentity(repo);
		const route = this.route(repo);
		const response = await this.request(new URL(`${route}/compare/${base}...${head}?per_page=1`, origin), [404]);
		if (response.status === 404) {
			await response.body?.cancel().catch(() => undefined);
			await this.commitTree(route, head);
			return false;
		}
		const result = record(await readJson(response, maxTreeResponseBytes));
		if (result.status === "ahead" || result.status === "identical")
			return record(result.merge_base_commit).sha === base;
		if (result.status === "behind" || result.status === "diverged") return false;
		throw new GithubError("GITHUB_COMPARE_INVALID");
	}

	private route(repo: Repo): string {
		const scopedPrivate = this.privateRepositories.size > 0;
		if (
			!validRepository(repo.owner, repo.name) ||
			repo.private !== scopedPrivate ||
			(scopedPrivate && (!this.token || !this.privateRepositories.has(`${repo.owner}/${repo.name}`.toLowerCase())))
		) {
			throw new GithubError("GITHUB_ACCESS_SCOPE");
		}
		return `/repos/${repo.owner}/${repo.name}`;
	}

	private async verifyIdentity(repo: Repo) {
		this.route(repo);
		const verified = await this.repo(repo.owner, repo.name);
		if (verified.id !== repo.id) throw new GithubError("GITHUB_ACCESS_SCOPE");
		return verified;
	}

	private async commitTree(route: string, sha: string): Promise<string> {
		const body = record(await this.json(`${route}/git/commits/${sha}`));
		const treeSha = record(body.tree).sha;
		if (body.sha !== sha || !isGithubSha(treeSha)) throw new GithubError("GITHUB_COMMIT_INVALID");
		return treeSha;
	}

	private async skillRoots(repo: Repo, sha: string) {
		if (!isGithubSha(sha)) throw new GithubError("GITHUB_COMMIT_INVALID");
		await this.verifyIdentity(repo);
		const route = this.route(repo);
		const rootSha = await this.commitTree(route, sha);
		let treeRequests = 0;
		const tree = async (sha: string, recursive = false) => {
			if (++treeRequests > maxTrees) throw new GithubError("GITHUB_SNAPSHOT_LIMIT");
			const suffix = recursive ? "?recursive=1" : "";
			const response = await this.json(`${route}/git/trees/${sha}${suffix}`, maxTreeResponseBytes);
			const result = parseTree(response, sha, recursive);
			if (result.truncated && !recursive) throw new GithubError("GITHUB_TREE_TRUNCATED");
			return result;
		};
		const roots = new Map<string, TreeEntry>();
		const { entries } = await tree(rootSha);
		for (const entry of entries) {
			if (entry.path === "skills-lock.json" && entry.mode !== "040000") roots.set(entry.path, entry);
			if (entry.path === ".agents" && entry.mode === "040000") {
				const { entries } = await tree(entry.sha);
				const root = entries.find(({ path }) => path === "skills");
				if (root) roots.set(".agents/skills", root);
			}
			if (entry.path === "ai-plugins" && entry.mode === "040000") {
				const { entries } = await tree(entry.sha);
				for (const plugin of entries) {
					if (`${entry.path}/${plugin.path}` === registryPath) {
						roots.set(registryPath, plugin);
						continue;
					}
					if (isDistribution(repo)) {
						const path = `ai-plugins/${plugin.path}/skills`;
						if (!distributionRoot(path)) continue;
						if (plugin.mode !== "040000") throw new GithubError("GITHUB_TREE_INVALID");
					}
					if (plugin.mode !== "040000") continue;
					const { entries } = await tree(plugin.sha);
					const root = entries.find(({ path }) => path === "skills");
					if (root) roots.set(`ai-plugins/${plugin.path}/skills`, root);
				}
			}
		}
		return { route, roots, tree };
	}

	private async publicBlob(route: string, sha: string, path: string, entry: TreeEntry): Promise<Buffer> {
		const file = path.split("/").map(encodeURIComponent).join("/");
		const request = ofetch.create({ retry: 0, redirect: "manual", credentials: "omit" }, { fetch: this.fetcher });
		const read = (url: string) =>
			request.raw(url, {
				responseType: "stream",
				signal: AbortSignal.timeout(8000),
				ignoreResponseError: true,
			});
		let response = await read(`https://ungh.cc${route}/files/${sha}/${file}`);
		if (response.status === 302) {
			await response.body?.cancel();
			const raw = `https://raw.githubusercontent.com${route.slice("/repos".length)}/${sha}/${file}`;
			if (response.headers.get("location") !== raw) throw new GithubError("GITHUB_REDIRECT_REJECTED");
			response = await read(raw);
		}
		if (response.status !== 200 || response.redirected || !response.body) {
			await response.body?.cancel();
			throw new GithubError("GITHUB_BLOB_INVALID");
		}
		const bytes = Buffer.alloc(entry.size);
		let offset = 0;
		const reader = response.body.getReader();
		for (;;) {
			const { value, done } = await reader.read();
			if (done) break;
			if (offset + value.length > entry.size) {
				await reader.cancel();
				throw new GithubError("GITHUB_BLOB_INVALID");
			}
			bytes.set(value, offset);
			offset += value.length;
		}
		const hash = createHash("sha1").update(`blob ${entry.size}\0`).update(bytes).digest("hex");
		if (offset !== entry.size || hash !== entry.sha) throw new GithubError("GITHUB_BLOB_INVALID");
		return bytes;
	}

	private async blob(route: string, entry: TreeEntry): Promise<Buffer> {
		const body = record(await this.json(`${route}/git/blobs/${entry.sha}`, Math.ceil(entry.size / 3) * 5 + 4096));
		if (
			body.sha !== entry.sha ||
			body.size !== entry.size ||
			body.encoding !== "base64" ||
			typeof body.content !== "string"
		) {
			throw new GithubError("GITHUB_BLOB_INVALID");
		}
		const encoded = body.content.replace(/[\r\n]/g, "");
		if (encoded.length !== Math.ceil(entry.size / 3) * 4) throw new GithubError("GITHUB_BLOB_INVALID");
		const bytes = Buffer.from(encoded, "base64");
		if (bytes.length !== entry.size || bytes.toString("base64") !== encoded)
			throw new GithubError("GITHUB_BLOB_INVALID");
		return bytes;
	}

	private async json(path: string, limit = 1024 * 1024): Promise<unknown> {
		return readJson(await this.request(new URL(path, origin)), limit);
	}

	private async request(url: URL, allowedStatus: number[] = []): Promise<Response> {
		const headers = new Headers({
			Accept: "application/vnd.github+json",
			"X-GitHub-Api-Version": "2022-11-28",
		});
		try {
			if (this.token) headers.set("Authorization", `Bearer ${this.token}`);
		} catch {
			throw new GithubError("GITHUB_ACCESS_SCOPE");
		}
		for (let attempt = 0; ; attempt++) {
			let response: Response;
			try {
				response = await this.fetcher(url, {
					headers,
					redirect: "manual",
					signal: AbortSignal.timeout(20_000),
				});
			} catch {
				throw new GithubError("GITHUB_NETWORK_FAILED");
			}
			if (response.redirected || (response.status >= 300 && response.status < 400)) {
				await response.body?.cancel().catch(() => undefined);
				throw new GithubError("GITHUB_REDIRECT_REJECTED", response.status);
			}
			const remaining = response.headers.get("x-ratelimit-remaining");
			if (remaining && /^\d+$/.test(remaining)) this.remaining = Number(remaining);
			if (response.ok || allowedStatus.includes(response.status)) return response;
			await response.body?.cancel().catch(() => undefined);
			const retryAfter = response.headers.get("retry-after");
			const limited =
				response.status === 429 ||
				(response.status === 403 && (retryAfter !== null || response.headers.get("x-ratelimit-remaining") === "0"));
			const wait =
				retryAfter === null
					? limited
						? Infinity
						: 100 * 2 ** attempt
					: /^\d+$/.test(retryAfter)
						? Number(retryAfter) * 1000
						: Date.parse(retryAfter) - Date.now();
			if (attempt >= 2 || !Number.isFinite(wait) || wait > 2000 || (!limited && response.status < 500)) {
				throw new GithubError(limited ? "GITHUB_RATE_LIMITED" : "GITHUB_REQUEST_FAILED", response.status);
			}
			await new Promise((resolve) => setTimeout(resolve, Math.max(wait, 0)));
		}
	}
}
