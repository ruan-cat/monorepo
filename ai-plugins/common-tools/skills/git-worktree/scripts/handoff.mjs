import { lstatSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
function requireMatch(ok, reason) {
	if (!ok) throw Error(reason);
}

// The host supplies fresh thread observations. A local marker alone never proves inactivity.
export function verifyRecovery(values, previous, revision) {
	const to = process.env.CODEX_THREAD_ID;
	requireMatch(
		uuid.test(previous) && uuid.test(to) && previous !== to && previous === values.previous,
		"当前线程或原负责人不匹配",
	);
	requireMatch(values.revision === String(revision ?? 0), "交接版本变化，请重新核实");
	const age = Date.now() - Date.parse(values.observed);
	requireMatch(values.confirmed && age >= 0 && age <= 120000, "缺少明确续接或观察结果过期");
	requireMatch(["idle", "notLoaded"].includes(values.runtime), "原线程仍在运行或状态不明");
	if (values.ended === "archived") {
		const folder = join(process.env.CODEX_HOME || join(homedir(), ".codex"), "archived_sessions");
		const names = readdirSync(folder).filter((x) => x.endsWith("-" + previous + ".jsonl"));
		requireMatch(names.length === 1 && lstatSync(join(folder, names[0])).isFile(), "未确认唯一的本机归档标记");
	} else {
		requireMatch(
			values.ended === "interrupted" &&
				values.runtime === "idle" &&
				values.interruptedTurn &&
				uuid.test(values.interruptedTurn),
			"需明确中断的末轮和空闲状态",
		);
	}
	return to;
}
export function changeOwner(data, to, event, observed, turn) {
	const now = new Date().toISOString();
	const history = [...(data.history ?? [])];
	if (!history.length && data.previousOwner && data.previousOwner !== data.owner) {
		history.push({ id: data.previousOwner, role: "previous", event: "transferred", at: data.updatedAt });
	}
	const createdBy = data.createdBy ?? (data.previousOwner ? undefined : data.owner);
	if (to !== data.owner) history.push({ id: data.owner, role: "previous", event, at: now, observed, turn });
	return {
		createdBy,
		previousOwner: to === data.owner ? data.previousOwner : data.owner,
		owner: to,
		history,
		revision: (data.revision ?? 0) + 1,
	};
}
