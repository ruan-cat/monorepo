// 仅用于 evals.json 的 health-and-echo-local；目标必须是专用的本地测试实例。
import { isDeepStrictEqual } from "node:util";

const [port, ...extra] = process.argv.slice(2);
if (extra.length || !/^[1-9]\d{0,4}$/.test(port ?? "") || Number(port) > 65535) {
	console.error("用法：node evals/verify-health-echo.mjs <本地测试端口>");
	process.exit(2);
}

const cases = [
	["health", undefined, 200, { ok: true }],
	["trim", '{"text":"  hello  "}', 200, { text: "hello" }],
	["blank", '{"text":"   "}', 400, null],
	["missing", "{}", 400, null],
	["number", '{"text":1}', 400, null],
	["invalid-json", "{", 400, null],
];

for (const [name, body, expectedStatus, expectedData] of cases) {
	const path = body === undefined ? "/health" : "/echo";
	try {
		const response = await fetch(`http://127.0.0.1:${port}${path}`, {
			method: body === undefined ? "GET" : "POST",
			headers: body === undefined ? {} : { "content-type": "application/json" },
			body,
			redirect: "error",
			signal: AbortSignal.timeout(5000),
		});
		const result = await response.json();
		const pass =
			response.status === expectedStatus &&
			result?.code === expectedStatus &&
			result.success === (expectedStatus === 200) &&
			typeof result.message === "string" &&
			isDeepStrictEqual(result.data, expectedData);
		console.log(
			JSON.stringify({
				name,
				status: response.status,
				code: typeof result?.code === "number" ? result.code : null,
				pass,
			}),
		);
		if (!pass) process.exitCode = 1;
	} catch (error) {
		console.error(JSON.stringify({ name, pass: false, error: error.name }));
		process.exitCode = 1;
	}
}
