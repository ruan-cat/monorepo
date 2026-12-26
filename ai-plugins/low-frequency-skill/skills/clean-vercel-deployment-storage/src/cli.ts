/** 独立分发保留 tsx 入口；完整仓库安装工作区依赖后可在技能目录用 pnpm exec vpx src/cli.ts <scan|execute|retention|verify>。只做参数解析与 IO 编排。 */
import { writeFileSync, readFileSync } from "node:fs";
import { resolveToken, createClient } from "./api.ts";
import { buildPlan, judgePreflight, reviewTargets } from "./core.ts";

function arg(name: string): string | undefined {
	const i = process.argv.indexOf(`--${name}`);
	if (i < 0) return undefined;
	const value = process.argv[i + 1];
	if (!value?.trim() || value.startsWith("--") || process.argv.lastIndexOf(`--${name}`) !== i)
		throw new Error(`--${name} 必须提供唯一值`);
	return value;
}
function num(name: string): number | undefined {
	const v = arg(name);
	if (v === undefined) return undefined;
	if (!/^[1-9]\d*$/.test(v) || !Number.isSafeInteger(Number(v))) throw new Error(`--${name} 必须为正整数`);
	return Number(v);
}

const usage =
	"用法: tsx src/cli.ts <scan|execute|retention|verify> [--team-id x] [--out x.json] [--report x.json] [--limit N] [--token x]";

async function main(): Promise<void> {
	const cmd = process.argv[2];
	if ((cmd === "--help" || cmd === "-h") && process.argv.length === 3) {
		console.log(usage);
		return;
	}
	if (cmd !== "scan" && cmd !== "execute" && cmd !== "retention" && cmd !== "verify") {
		console.error(usage);
		process.exitCode = 1;
		return;
	}
	// 不接受未识别的写操作参数，避免把拼错的限额或项目过滤器当作全量。
	if (cmd === "execute" || cmd === "retention") {
		const allowed =
			cmd === "execute"
				? ["--report", "--limit", "--concurrency"]
				: ["--preview", "--production", "--canceled", "--errored"];
		allowed.push("--team-id", "--token");
		for (let i = 3; i < process.argv.length; i += 2) {
			const flag = process.argv[i];
			if (!allowed.includes(flag)) throw new Error("不支持的写操作参数，请核对参数名及空格分隔的值");
			arg(flag.slice(2));
		}
	}
	const token = resolveToken(arg("token"));
	const client = createClient(token);

	if (cmd === "scan") {
		const targetTeam = arg("team-id") ?? process.env.VERCEL_TEAM_ID;
		if (!targetTeam) throw new Error("缺少 --team-id 或 VERCEL_TEAM_ID");
		// preflight：身份 + 团队归属 + 角色判定，证据写入报告
		const me = await client.getMe();
		const teams = await client.getTeams();
		const preflight = judgePreflight({ identity: me.username, teams, targetTeamId: targetTeam });
		console.log(`preflight: ${JSON.stringify(preflight)}`);
		if (preflight.status !== "PASS") {
			console.error(`权限预检未通过：${preflight.reason}`);
			process.exit(2);
		}
		const teamId = preflight.teamId!; // slug 已解析为 canonical team_xxx
		const deps = await client.listAllDeployments(teamId);
		const names = await client.listProjectNames(teamId);
		const { summary, entries } = buildPlan(deps, names);
		const out = arg("out") ?? "dry-run-report.json";
		writeFileSync(
			out,
			JSON.stringify(
				{ scannedAt: new Date().toISOString(), teamId, preflight, summary, deployments: entries },
				null,
				2,
			),
		);
		console.log(JSON.stringify(summary, null, 2));
		console.log(`\nreport → ${out}`);
	} else if (cmd === "execute") {
		const report = JSON.parse(readFileSync(arg("report") ?? "dry-run-report.json", "utf8"));
		// 门控：报告必须携带通过的 preflight 证据，并重新核对身份、团队与当前候选
		if (report.preflight?.status !== "PASS") {
			console.error("报告缺少通过记录的 preflight 证据，拒绝执行。请先重新运行 scan 生成带预检的清单。");
			process.exit(2);
		}
		const teamId = report.teamId;
		const requested = arg("team-id");
		if (!teamId || teamId !== report.preflight.teamId || (requested && requested !== teamId))
			throw new Error("报告与预检或指定的团队 ID 不一致，请重新扫描");
		const limit = num("limit");
		const concurrency = num("concurrency") ?? 3;
		const me = await client.getMe();
		const current = judgePreflight({ identity: me.username, teams: await client.getTeams(), targetTeamId: teamId });
		if (current.status !== "PASS" || current.teamId !== teamId || current.identity !== report.preflight.identity)
			throw new Error("当前身份或团队权限与预检不符，请重新扫描");
		const plan = buildPlan(await client.listAllDeployments(teamId), await client.listProjectNames(teamId));
		const { targets, missing } = reviewTargets(report.deployments, plan.entries, limit);
		const queue = [...targets];
		const results: unknown[] = [];
		let done = 0;
		let stopped = false;
		async function worker() {
			while (!stopped && queue.length) {
				const t = queue.shift()!;
				const r = await client.deleteDeployment(t.uid, teamId).catch(() => ({
					ok: false,
					error: "请求异常，结果待复核",
				}));
				if (!r.ok) stopped = true;
				results.push({ ...r, uid: t.uid, project: t.project });
				done++;
				if (done % 10 === 0 || !r.ok)
					console.log(
						`[${done}/${targets.length}] ${r.ok ? "OK" : "FAIL"} ${t.project} ${t.uid}${r.ok ? "" : " :: " + r.error}`,
					);
			}
		}
		await Promise.all(Array.from({ length: Math.min(concurrency, 3) }, worker));
		const ok = results.filter((r: any) => r.ok).length;
		const fail = results.filter((r: any) => !r.ok);
		writeFileSync(
			"execution-report.json",
			JSON.stringify(
				{
					ranAt: new Date().toISOString(),
					total: results.length,
					ok,
					fail: fail.length,
					missing,
					pending: queue.map((t) => t.uid),
					results,
				},
				null,
				2,
			),
		);
		console.log(`\nDONE ok=${ok} fail=${fail.length} missing=${missing.length} pending=${queue.length}`);
		if (fail.length) process.exitCode = 1;
	} else if (cmd === "retention") {
		const teamId = arg("team-id") ?? process.env.VERCEL_TEAM_ID;
		if (!teamId) throw new Error("缺少 --team-id 或 VERCEL_TEAM_ID");
		const policy = {
			expiration: arg("preview") ?? "1m",
			expirationProduction: arg("production") ?? "1m",
			expirationCanceled: arg("canceled") ?? "1m",
			expirationErrored: arg("errored") ?? "1m",
		};
		const projects = await client.listProjectIds(teamId);
		let fail = 0;
		for (const p of projects) {
			const r = await client.setRetention(p.id, teamId, policy);
			if (!r.ok) fail++;
			console.log(`${r.ok ? "OK " : "FAIL"} ${p.name}${r.ok ? "" : " :: " + r.status + " " + r.error}`);
		}
		console.log(`\nRETENTION total=${projects.length} fail=${fail}`);
		if (fail) process.exitCode = 1;
	} else if (cmd === "verify") {
		const teamId = arg("team-id") ?? process.env.VERCEL_TEAM_ID;
		if (!teamId) throw new Error("缺少 --team-id 或 VERCEL_TEAM_ID");
		const deps = await client.listAllDeployments(teamId);
		const names = await client.listProjectNames(teamId);
		const per = new Map<string, { total: number; production: number }>();
		for (const d of deps) {
			const pid = d.projectId ?? "unknown";
			const s = per.get(pid) ?? { total: 0, production: 0 };
			s.total++;
			if (d.target === "production") s.production++;
			per.set(pid, s);
		}
		console.log(`TOTAL remaining: ${deps.length}`);
		for (const [pid, s] of [...per].sort())
			console.log(
				`${(names[pid] ?? pid).padEnd(36)} total=${s.total} production=${s.production} preview=${s.total - s.production}`,
			);
	}
}

main().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
