import { createRequire } from "node:module";
import { existsSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";

function loadDefineTool() {
	const start = process.argv[1] ? realpathSync(process.argv[1]) : "";
	let current = start ? dirname(start) : "";
	while (current) {
		const pkg = join(current, "node_modules", "@deepseek-ai", "dsh-tools", "package.json");
		if (existsSync(pkg)) return createRequire(pkg)("@deepseek-ai/dsh-tools").defineTool;
		const parent = dirname(current);
		if (parent === current) break;
		current = parent;
	}
	throw new Error("dsh-tool-set-session-title cannot find @deepseek-ai/dsh-tools next to the running dsh");
}

export const name = "tool-set-session-title";
export const inject = ["tools", "sessionTitle"];

const OUTPUT = {
	schema: {
		type: "object",
		additionalProperties: false,
		properties: {
			title: { type: "string", required: true },
		},
	},
	render: (_args, value) => [{ type: "text", text: value.title }],
};

export function apply(ctx) {
	const defineTool = loadDefineTool();
	ctx.tools.register(
		defineTool({
			name: "set_session_title",
			description:
				"Rename the current session title and pin it so automatic titling does not replace it. Pass the full title, for example ct-2026-12-5-shortname.",
			parameters: {
				title: {
					type: "string",
					required: true,
					description: "Visible session title. A blank title is rejected. The host caps length at maxTitleBytes.",
				},
			},
			output: OUTPUT,
			execute(args, exec) {
				if (exec.agent == null) throw new Error("set_session_title requires the current agent session");
				const title = typeof args.title === "string" ? args.title.trim() : "";
				if (title === "") throw new Error("set_session_title requires a non-blank title");
				const snapshot = ctx.sessionTitle.rename(exec.agent.session, title);
				return { title: snapshot.title };
			},
			presentCall: (args) => ({ card: "generic", title: "Rename session", kind: "other", rawInput: args.title }),
		}),
	);
}
