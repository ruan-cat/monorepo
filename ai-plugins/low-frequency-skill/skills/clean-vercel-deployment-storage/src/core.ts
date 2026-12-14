/** 纯函数层：保留策略、分页合并、摘要。禁止任何 IO 与第三方依赖。 */
export type PlanAction = "KEEP" | "DELETE" | "SKIP-BUILDING";

export interface DeploymentLike {
	uid: string;
	projectId?: string;
	target?: string;
	readyState?: string;
	createdAt: number;
	url?: string;
}

export interface PlanEntry {
	project: string;
	uid: string;
	url: string;
	target: string;
	readyState: string;
	createdAt: string;
	action: PlanAction;
}

export interface PlanSummary {
	totalProjects: number;
	totalDeployments: number;
	keep: number;
	delete: number;
	skipBuilding: number;
}

export const SKIP_STATES = ["BUILDING", "QUEUED", "INITIALIZING"];

export function mergePages<T extends { uid: string }>(accumulated: Map<string, T>, page: T[]): number {
	let fresh = 0;
	for (const d of page) {
		if (!accumulated.has(d.uid)) {
			accumulated.set(d.uid, d);
			fresh++;
		}
	}
	return fresh;
}

export function buildPlan(
	deployments: DeploymentLike[],
	projectNames: Record<string, string> = {},
): { summary: PlanSummary; entries: PlanEntry[] } {
	const byProject = new Map<string, DeploymentLike[]>();
	for (const d of deployments) {
		const pid = d.projectId ?? "unknown";
		if (!byProject.has(pid)) byProject.set(pid, []);
		byProject.get(pid)!.push(d);
	}

	const entries: PlanEntry[] = [];
	for (const [pid, deps] of byProject) {
		const name = projectNames[pid] ?? pid;
		const production = deps.filter((d) => d.target === "production").sort((a, b) => b.createdAt - a.createdAt);
		const latest = production[0]?.createdAt;
		const latestReady = production.find((d) => d.readyState === "READY")?.createdAt;
		for (const d of deps) {
			const protectedProduction =
				d.target === "production" &&
				(d.createdAt === latest || (d.readyState === "READY" && d.createdAt === latestReady));
			let action: PlanAction = "KEEP";
			if (SKIP_STATES.includes(d.readyState ?? "")) action = "SKIP-BUILDING";
			else if (
				d.projectId?.trim() &&
				!protectedProduction &&
				["READY", "ERROR", "CANCELED"].includes(d.readyState ?? "")
			)
				action = "DELETE";
			entries.push({
				project: name,
				uid: d.uid,
				url: d.url ?? "",
				target: d.target ?? "preview",
				readyState: d.readyState ?? "UNKNOWN",
				createdAt: new Date(d.createdAt).toISOString(),
				action,
			});
		}
	}

	entries.sort((a, b) => a.project.localeCompare(b.project) || b.createdAt.localeCompare(a.createdAt));
	return { summary: summarize(entries), entries };
}

/** 先截取已审核的范围，再复核当前计划。缺失项不得由后续候选补位。 */
export function reviewTargets(report: PlanEntry[], current: PlanEntry[], limit?: number) {
	const selected = report.filter((entry) => entry.action === "DELETE").slice(0, limit);
	const live = new Map(current.map((entry) => [entry.uid, entry]));
	const targets: PlanEntry[] = [];
	const missing: string[] = [];
	const seen = new Set<string>();
	for (const entry of selected) {
		if (!entry.uid || seen.has(entry.uid)) throw new Error("报告中的部署 ID 缺失或重复，请重新扫描");
		seen.add(entry.uid);
		const now = live.get(entry.uid);
		if (!now) {
			missing.push(entry.uid);
			continue;
		}
		if (
			now.action !== "DELETE" ||
			now.project !== entry.project ||
			now.target !== entry.target ||
			now.createdAt !== entry.createdAt ||
			now.readyState !== entry.readyState
		) {
			throw new Error("部署归属、状态或保留计划已变化，请重新扫描并确认");
		}
		targets.push(now);
	}
	return { targets, missing };
}

export function summarize(entries: PlanEntry[]): PlanSummary {
	return {
		totalProjects: new Set(entries.map((e) => e.project)).size,
		totalDeployments: entries.length,
		keep: entries.filter((e) => e.action === "KEEP").length,
		delete: entries.filter((e) => e.action === "DELETE").length,
		skipBuilding: entries.filter((e) => e.action === "SKIP-BUILDING").length,
	};
}

/** token 权限预检：纯函数，输入身份与团队成员关系，输出 PASS/FAIL 证据。 */
export const PASS_ROLES = ["OWNER", "DEVELOPER"];

export interface PreflightInput {
	identity?: string;
	teams: { id: string; slug?: string; name?: string; role?: string; plan?: string }[];
	targetTeamId: string;
}

export interface PreflightResult {
	status: "PASS" | "FAIL";
	identity?: string;
	teamId?: string;
	role?: string;
	plan?: string;
	reason?: string;
}

export function judgePreflight(input: PreflightInput): PreflightResult {
	const { identity, teams, targetTeamId } = input;
	if (!identity) return { status: "FAIL", reason: "无法确认 token 身份（GET /v2/user 未返回 username）" };
	const team = teams.find((t) => t.id === targetTeamId || t.slug === targetTeamId);
	if (!team)
		return {
			status: "FAIL",
			reason: `目标团队 ${targetTeamId} 不在 token 所属账号的团队列表中（token 可能属于另一账号）`,
		};
	if (!PASS_ROLES.includes(team.role ?? "")) {
		return {
			status: "FAIL",
			identity,
			teamId: team.id,
			role: team.role ?? "UNKNOWN",
			reason: `团队角色 ${team.role ?? "UNKNOWN"} 无删除部署权限，请到 Vercel Dashboard → Team Settings → Members 提权为 OWNER 或 DEVELOPER`,
		};
	}
	return { status: "PASS", identity, teamId: team.id, role: team.role, plan: team.plan };
}
